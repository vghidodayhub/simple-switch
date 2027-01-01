/**
 * Measures whether implemented SEO recommendations actually worked.
 *
 * - Rows with a URL but no before-snapshot get one (the 14 days before implementation).
 * - Rows 14+ days old get an after-snapshot from the equivalent window and a verdict.
 * Runs daily via cron; also callable by an admin from the UI.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { requireAdmin, HttpError } from '../_shared/corpus-auth.ts';
import { gscHeaders, resolveGscProperty } from '../_shared/gsc-connection.ts';

const GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
const DEFAULT_SITE = 'https://www.thebulletinbriefs.in/';
const MEASURE_AFTER_DAYS = 14;
const WINDOW = 14;

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}
function shift(from: Date, days: number) {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function gscQuery(siteUrl: string, body: unknown) {
  const res = await fetch(
    `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: await gscHeaders(),
      body: JSON.stringify(body),
    },
  );
  const text = await res.text();
  if (!res.ok) throw new Error(`GSC ${res.status}: ${text}`);
  return JSON.parse(text);
}

async function urlMetrics(siteUrl: string, url: string, startDate: string, endDate: string) {
  const data = await gscQuery(siteUrl, {
    startDate,
    endDate,
    dimensions: ['page'],
    dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'equals', expression: url }] }],
    rowLimit: 1,
  });
  const row = data?.rows?.[0];
  return {
    clicks: row?.clicks ?? 0,
    impressions: row?.impressions ?? 0,
    ctr: row?.ctr ?? 0,
    position: row?.position ?? 0,
  };
}

/** Verdict rules are fixed in code — never left to a model. */
function classify(before: any, after: any) {
  if ((before.impressions ?? 0) < 20 && (after.impressions ?? 0) < 20) {
    return { outcome: 'INSUFFICIENT_DATA', reason: 'Too few impressions in both windows to judge.' };
  }
  const clickDelta = (after.clicks ?? 0) - (before.clicks ?? 0);
  const imprDelta = (after.impressions ?? 0) - (before.impressions ?? 0);
  const posDelta = (before.position ?? 0) - (after.position ?? 0); // positive = moved up
  const clickPct = before.clicks > 0 ? clickDelta / before.clicks : clickDelta > 0 ? 1 : 0;

  if (clickPct >= 0.2 || (clickDelta > 0 && posDelta >= 1)) {
    return {
      outcome: 'WORKED',
      reason: `Clicks ${before.clicks} → ${after.clicks}, position ${before.position?.toFixed(1)} → ${after.position?.toFixed(1)}.`,
    };
  }
  if (clickPct <= -0.2 || posDelta <= -2) {
    return {
      outcome: 'DECLINED',
      reason: `Clicks ${before.clicks} → ${after.clicks}, position ${before.position?.toFixed(1)} → ${after.position?.toFixed(1)}.`,
    };
  }
  return {
    outcome: 'NO_CHANGE',
    reason: `Clicks ${before.clicks} → ${after.clicks}, impressions ${before.impressions} → ${after.impressions}.`,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    await requireAdmin(req);
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const { data: configured } = await admin.from('gsc_config').select('site_url').limit(1).maybeSingle();
    const siteUrl = await resolveGscProperty(DEFAULT_SITE, configured?.site_url);

    const { data: rows, error } = await admin
      .from('gsc_implemented_recommendations')
      .select('id, url, rec_key, created_at, implemented_at, before_clicks, measured_at, outcome')
      .limit(200);
    if (error) throw error;

    let snapshotted = 0;
    let measured = 0;
    const skipped: string[] = [];

    for (const row of rows || []) {
      const url = row.url || (row.rec_key?.startsWith('http') ? row.rec_key : null);
      if (!url) {
        skipped.push(`${row.id}: no URL`);
        continue;
      }
      const implementedAt = new Date(row.implemented_at || row.created_at);

      // 1. Before-snapshot: the 14 days leading up to implementation.
      if (row.before_clicks === null || row.before_clicks === undefined) {
        try {
          const before = await urlMetrics(siteUrl, url, iso(shift(implementedAt, -WINDOW)), iso(implementedAt));
          await admin
            .from('gsc_implemented_recommendations')
            .update({
              url,
              implemented_at: implementedAt.toISOString(),
              before_clicks: before.clicks,
              before_impressions: before.impressions,
              before_ctr: before.ctr,
              before_position: before.position,
            })
            .eq('id', row.id);
          snapshotted++;
        } catch (e) {
          skipped.push(`${url}: before snapshot failed (${(e as Error).message})`);
        }
        continue;
      }

      // 2. After-snapshot + verdict once enough time has passed.
      const ageDays = (Date.now() - implementedAt.getTime()) / 86400000;
      if (ageDays < MEASURE_AFTER_DAYS || row.measured_at) continue;

      try {
        const after = await urlMetrics(
          siteUrl,
          url,
          iso(shift(implementedAt, 1)),
          iso(shift(implementedAt, WINDOW + 1)),
        );
        const { data: full } = await admin
          .from('gsc_implemented_recommendations')
          .select('before_clicks, before_impressions, before_ctr, before_position')
          .eq('id', row.id)
          .maybeSingle();
        const verdict = classify(full || {}, after);
        await admin
          .from('gsc_implemented_recommendations')
          .update({
            after_clicks: after.clicks,
            after_impressions: after.impressions,
            after_ctr: after.ctr,
            after_position: after.position,
            measured_at: new Date().toISOString(),
            outcome: verdict.outcome,
            outcome_reason: verdict.reason,
          })
          .eq('id', row.id);
        measured++;
      } catch (e) {
        skipped.push(`${url}: after snapshot failed (${(e as Error).message})`);
      }
    }

    return new Response(JSON.stringify({ snapshotted, measured, skipped }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('gsc-measure-outcomes error', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: e instanceof HttpError ? e.status : 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
