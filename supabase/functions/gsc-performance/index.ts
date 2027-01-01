import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { gscHeaders, resolveGscProperty, GscSelectionRequired } from '../_shared/gsc-connection.ts';

const GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
const DEFAULT_SITE = 'https://www.thebulletinbriefs.in/';

function daysAgo(d: number) {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() - d);
  return dt.toISOString().slice(0, 10);
}

// Resolve the analysis window. Short windows (1-2 days) run right up to today so
// recommendations reflect the freshest crawl data; longer windows keep the
// classic 1-day lag GSC recommends for stable numbers.
function resolveWindow(windowDays: number) {
  const w = Math.max(1, Math.min(90, Math.round(windowDays || 28)));
  const lag = w <= 2 ? 0 : 1;
  return {
    days: w,
    startDate: daysAgo(w + lag - 1),
    endDate: daysAgo(lag),
    prevStartDate: daysAgo(2 * w + lag - 1),
    prevEndDate: daysAgo(w + lag),
  };
}

async function gscQuery(siteUrl: string, body: any) {
  const url = `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: await gscHeaders(),
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GSC ${res.status}: ${text}`);
  return JSON.parse(text);
}

// URL Inspection through the same connector gateway used for search analytics.
async function gscInspect(siteUrl: string, inspectionUrl: string) {
  const res = await fetch(`${GATEWAY}/v1/urlInspection/index:inspect`, {
    method: 'POST',
    headers: await gscHeaders(),
    body: JSON.stringify({ inspectionUrl, siteUrl }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GSC inspect ${res.status}: ${text}`);
  return JSON.parse(text);
}

// Map Google's raw inspection result to a stable state we can score on.
function classifyIndexState(indexStatus: any): string {
  if (!indexStatus) return 'UNKNOWN';
  const verdict = indexStatus.verdict;
  const coverage: string = indexStatus.coverageState || '';
  const userCanonical = indexStatus.userCanonical;
  const googleCanonical = indexStatus.googleCanonical;
  const c = coverage.toLowerCase();

  if (verdict === 'PASS' || c.includes('submitted and indexed') || c.includes('indexed, not submitted')) {
    if (userCanonical && googleCanonical && userCanonical !== googleCanonical) return 'CANONICAL_PROBLEM';
    return 'INDEXED';
  }
  if (c.includes('crawled - currently not indexed')) return 'CRAWLED_NOT_INDEXED';
  if (c.includes('discovered - currently not indexed')) return 'DISCOVERED_NOT_INDEXED';
  if (c.includes('duplicate') || c.includes('alternate page') || c.includes('canonical')) return 'CANONICAL_PROBLEM';
  if (verdict === 'FAIL' || verdict === 'NEUTRAL' || c.includes('excluded') || c.includes('blocked') || c.includes('noindex')) return 'EXCLUDED';
  return 'UNKNOWN';
}

// Very small HTML link extractor — good enough for an in-site link graph.
function extractInternalSlugs(html: string): string[] {
  const out = new Set<string>();
  if (!html) return [];
  const re = /href\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const href = m[1];
    const path = href.replace(/^https?:\/\/[^/]+/i, '');
    const a = path.match(/^\/article\/([^/?#]+)/);
    if (a) out.add(decodeURIComponent(a[1]));
  }
  const placeholder = /\[INTERNAL:([^\]]+)\]/g;
  while ((m = placeholder.exec(html))) out.add(m[1].trim());
  return Array.from(out);
}

function aggregate(rows: any[]) {
  let clicks = 0, impressions = 0, posSum = 0, ctrSum = 0;
  for (const r of rows) {
    clicks += r.clicks || 0;
    impressions += r.impressions || 0;
    posSum += (r.position || 0) * (r.impressions || 0);
    ctrSum += (r.ctr || 0) * (r.impressions || 0);
  }
  return {
    clicks,
    impressions,
    avgPosition: impressions ? posSum / impressions : 0,
    avgCtr: impressions ? ctrSum / impressions : 0,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // admin check
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: profile } = await admin.from('profiles').select('role').eq('id', claims.claims.sub).maybeSingle();
    if (profile?.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body: any = await req.json().catch(() => ({}));
    const { action = 'overview', siteUrl, windowDays = 28 } = body;
    const W = resolveWindow(windowDays);
    // Short "recent" comparison window used for momentum/delta signals.
    const deltaDays = W.days <= 2 ? W.days : 7;
    const deltaLag = W.days <= 2 ? 0 : 1;
    let site = siteUrl as string | undefined;
    if (!site) {
      const { data: cfg } = await admin.from('gsc_config').select('site_url').limit(1).maybeSingle();
      site = cfg?.site_url || DEFAULT_SITE;
    }
    if (action !== 'internal-links') {
      const { data: configured } = await admin.from('gsc_config').select('id, site_url').limit(1).maybeSingle();
      site = await resolveGscProperty(DEFAULT_SITE, typeof siteUrl === 'string' ? siteUrl : configured?.site_url);
      if (action === 'select-property') {
        if (typeof siteUrl !== 'string') throw new Error('Choose a Search Console property.');
        const result = configured
          ? await admin.from('gsc_config').update({ site_url: site }).eq('id', configured.id)
          : await admin.from('gsc_config').insert({ site_url: site, is_active: true });
        if (result.error) throw result.error;
        return new Response(JSON.stringify({ success: true, siteUrl: site }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    // cache
    const cacheKey = `${action}:${W.days}d:${site}`;
    const forceRefresh = body?.forceRefresh === true;
    const skipCache = action === 'all-articles' || action === 'indexing-sample' || forceRefresh;
    const { data: cached } = skipCache
      ? { data: null as any }
      : await admin.from('gsc_insights_cache').select('payload, expires_at').eq('cache_key', cacheKey).maybeSingle();
    if (cached && new Date(cached.expires_at) > new Date()) {
      return new Response(JSON.stringify({ cached: true, ...cached.payload as any }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let payload: any = {};

    if (action === 'overview') {
      const cur = await gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: [], rowLimit: 1 });
      const prev = await gscQuery(site!, { startDate: W.prevStartDate, endDate: W.prevEndDate, dimensions: [], rowLimit: 1 });
      const curAgg = aggregate(cur.rows || []);
      const prevAgg = aggregate(prev.rows || []);
      payload = { current: curAgg, previous: prevAgg, windowDays: W.days };
    } else if (action === 'top-queries') {
      const data = await gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: ['query'], rowLimit: 100 });
      payload = { rows: (data.rows || []).map((r: any) => ({ query: r.keys[0], ...r })) };
    } else if (action === 'top-pages') {
      const data = await gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: ['page'], rowLimit: 50 });
      payload = { rows: (data.rows || []).map((r: any) => ({ page: r.keys[0], ...r })) };
    } else if (action === 'trending') {
      const cur = await gscQuery(site!, { startDate: daysAgo(deltaDays + deltaLag - 1), endDate: daysAgo(deltaLag), dimensions: ['query'], rowLimit: 200 });
      const prev = await gscQuery(site!, { startDate: daysAgo(2 * deltaDays + deltaLag - 1), endDate: daysAgo(deltaDays + deltaLag), dimensions: ['query'], rowLimit: 200 });
      const prevMap = new Map<string, any>();
      for (const r of prev.rows || []) prevMap.set(r.keys[0], r);
      const movers = (cur.rows || []).map((r: any) => {
        const p = prevMap.get(r.keys[0]) || { clicks: 0, impressions: 0, position: 0 };
        return {
          query: r.keys[0],
          clicks: r.clicks,
          impressions: r.impressions,
          position: r.position,
          ctr: r.ctr,
          clicksDelta: r.clicks - (p.clicks || 0),
          impressionsDelta: r.impressions - (p.impressions || 0),
        };
      }).sort((a: any, b: any) => b.clicksDelta - a.clicksDelta);
      payload = { rows: movers.slice(0, 50), windowDays: deltaDays };
    } else if (action === 'low-ctr') {
      const data = await gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: ['page', 'query'], rowLimit: 500 });
      const opps = (data.rows || [])
        .map((r: any) => ({ page: r.keys[0], query: r.keys[1], ...r }))
        .filter((r: any) => r.impressions >= (W.days <= 2 ? 10 : 100) && r.ctr < 0.02 && r.position <= 20)
        .sort((a: any, b: any) => b.impressions - a.impressions)
        .slice(0, 30);
      payload = { rows: opps };
    } else if (action === 'position-near-top') {
      const data = await gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: ['page', 'query'], rowLimit: 500 });
      const opps = (data.rows || [])
        .map((r: any) => ({ page: r.keys[0], query: r.keys[1], ...r }))
        .filter((r: any) => r.position >= 8 && r.position <= 20 && r.impressions >= (W.days <= 2 ? 5 : 50))
        .sort((a: any, b: any) => b.impressions - a.impressions)
        .slice(0, 30);
      payload = { rows: opps };
    } else if (action === 'all-articles') {
      // (unchanged)
      const {
        search = '',
        categoryId = null,
        bucket = 'all',
        sortBy = 'opportunity',
        page = 1,
        pageSize = 25,
      } = body || {};

      // Fetch GSC page-level metrics (28d) — tolerate failures so zero-traffic articles still return
      const metricsMap = new Map<string, any>();
      const cur7Map = new Map<string, number>();
      const prev7Map = new Map<string, number>();
      let gscOk = true;
      let gscError: string | null = null;
      try {
        const [gscMain, cur7, prev7] = await Promise.all([
          gscQuery(site!, { startDate: W.startDate, endDate: W.endDate, dimensions: ['page'], rowLimit: 5000 }),
          gscQuery(site!, { startDate: daysAgo(deltaDays + deltaLag - 1), endDate: daysAgo(deltaLag), dimensions: ['page'], rowLimit: 5000 }),
          gscQuery(site!, { startDate: daysAgo(2 * deltaDays + deltaLag - 1), endDate: daysAgo(deltaDays + deltaLag), dimensions: ['page'], rowLimit: 5000 }),
        ]);
        for (const r of gscMain.rows || []) {
          metricsMap.set(r.keys[0], { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position });
        }
        for (const r of cur7.rows || []) cur7Map.set(r.keys[0], r.clicks || 0);
        for (const r of prev7.rows || []) prev7Map.set(r.keys[0], r.clicks || 0);
      } catch (e: any) {
        gscOk = false;
        gscError = e?.message || String(e);
        console.error('gsc all-articles: GSC fetch failed, continuing without metrics:', gscError);
      }

      // Fetch all published articles
      let q = admin
        .from('articles')
        .select('id, slug, title, meta_title, meta_description, excerpt, published_at, views_count, category_id')
        .eq('published', true);
      if (search) q = q.ilike('title', `%${search}%`);
      if (categoryId) q = q.eq('category_id', categoryId);
      const { data: articles, error: aerr } = await q.order('published_at', { ascending: false }).limit(5000);
      if (aerr) {
        console.error('gsc all-articles: articles query failed', aerr);
        throw aerr;
      }

      // Fetch categories separately to avoid embed-relationship failures
      const catIds = Array.from(new Set((articles || []).map((a: any) => a.category_id).filter(Boolean)));
      const catMap = new Map<string, string>();
      if (catIds.length) {
        const { data: cats } = await admin.from('categories').select('id, name').in('id', catIds);
        for (const c of cats || []) catMap.set(c.id, c.name);
      }

      const siteOrigin = site!.replace(/\/$/, '');
      const now = Date.now();
      const enriched = (articles || []).map((a: any) => {
        const url = `${siteOrigin}/article/${a.slug}`;
        const m = metricsMap.get(url) || metricsMap.get(url + '/') || null;
        const clicks7 = cur7Map.get(url) || 0;
        const prevClicks7 = prev7Map.get(url) || 0;
        const clicksDelta = clicks7 - prevClicks7;
        const impressions = m?.impressions || 0;
        const ctr = m?.ctr || 0;
        const position = m?.position || 0;
        const ageDays = a.published_at ? (now - new Date(a.published_at).getTime()) / 86400000 : 999;
        // opportunity: high impressions × low ctr + near top bonus + stale bonus
        let opportunityScore = impressions * (1 - ctr);
        if (position >= 8 && position <= 20) opportunityScore += impressions * 0.5;
        if (impressions === 0 && ageDays > (W.days <= 2 ? 2 : 14)) opportunityScore += 20; // zero-traffic older articles
        opportunityScore = Math.round(opportunityScore);
        return {
          id: a.id,
          slug: a.slug,
          title: a.title,
          meta_title: a.meta_title,
          meta_description: a.meta_description,
          excerpt: a.excerpt,
          published_at: a.published_at,
          category: catMap.get(a.category_id) || null,
          url,
          clicks: m?.clicks || 0,
          impressions,
          ctr,
          position,
          clicksDelta,
          ageDays: Math.round(ageDays),
          hasData: !!m,
          opportunityScore,
        };
      });

      // Bucket filter
      let filtered = enriched;
      if (bucket === 'zero-traffic') filtered = enriched.filter((a) => a.impressions === 0);
      else if (bucket === 'low-ctr') filtered = enriched.filter((a) => a.impressions >= (W.days <= 2 ? 5 : 50) && a.ctr < 0.02);
      else if (bucket === 'near-top-10') filtered = enriched.filter((a) => a.position >= 8 && a.position <= 20);
      else if (bucket === 'declining') filtered = enriched.filter((a) => a.clicksDelta < (W.days <= 2 ? 0 : -2));
      else if (bucket === 'new-no-data') filtered = enriched.filter((a) => !a.hasData && a.ageDays <= (W.days <= 2 ? 3 : 14));

      // Sort
      const sortFns: Record<string, (a: any, b: any) => number> = {
        opportunity: (a, b) => b.opportunityScore - a.opportunityScore,
        impressions: (a, b) => b.impressions - a.impressions,
        clicks: (a, b) => b.clicks - a.clicks,
        ctr: (a, b) => b.ctr - a.ctr,
        position: (a, b) => (a.position || 999) - (b.position || 999),
        publishedAt: (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime(),
      };
      filtered.sort(sortFns[sortBy] || sortFns.opportunity);

      const total = filtered.length;
      const start = (page - 1) * pageSize;
      const rows = filtered.slice(start, start + pageSize);
      payload = { rows, total, page, pageSize, gscOk, gscError, windowDays: W.days, windowStart: W.startDate, windowEnd: W.endDate };
    } else if (action === 'indexing-sample') {
      // Throttled URL Inspection sampling. Each URL is re-checked at most once per 24h.
      // batchSize 0 = read cached verdicts only (no API calls).
      const rawBatch = body?.batchSize;
      const batchSize = Math.max(0, Math.min(30, rawBatch === undefined || rawBatch === null ? 25 : Number(rawBatch) || 0));
      const siteOrigin = site!.replace(/\/$/, '');
      const staleBefore = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

      const { data: articles } = await admin
        .from('articles')
        .select('id, slug, title, published_at, updated_at, views_count')
        .eq('published', true)
        .order('published_at', { ascending: false })
        .limit(2000);

      const { data: existing } = await admin
        .from('seo_url_index_status')
        .select('url, state, checked_at');
      const statusMap = new Map<string, any>();
      for (const s of existing || []) statusMap.set(s.url, s);

      // Priority: never-checked recent articles first, then stale checks, newest first.
      const candidates = (articles || [])
        .map((a: any) => ({ ...a, url: `${siteOrigin}/article/${a.slug}` }))
        .filter((a: any) => {
          const s = statusMap.get(a.url);
          return !s || s.checked_at < staleBefore;
        })
        .sort((a: any, b: any) => {
          const aNew = statusMap.has(a.url) ? 1 : 0;
          const bNew = statusMap.has(b.url) ? 1 : 0;
          if (aNew !== bNew) return aNew - bNew;
          return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
        })
        .slice(0, batchSize);

      let inspected = 0;
      let inspectError: string | null = null;
      for (const c of candidates) {
        try {
          const result = await gscInspect(site!, c.url);
          const idx = result?.inspectionResult?.indexStatusResult;
          const state = classifyIndexState(idx);
          await admin.from('seo_url_index_status').upsert({
            url: c.url,
            article_id: c.id,
            state,
            verdict: idx?.verdict || null,
            coverage_state: idx?.coverageState || null,
            robots_txt_state: idx?.robotsTxtState || null,
            indexing_state: idx?.indexingState || null,
            page_fetch_state: idx?.pageFetchState || null,
            user_canonical: idx?.userCanonical || null,
            google_canonical: idx?.googleCanonical || null,
            last_crawl_time: idx?.lastCrawlTime || null,
            raw: idx || null,
            checked_at: new Date().toISOString(),
          }, { onConflict: 'url' });
          inspected++;
        } catch (e: any) {
          inspectError = e?.message || String(e);
          console.error('inspect failed', c.url, inspectError);
          break; // stop the batch on API failure (quota / auth) rather than burning retries
        }
        await new Promise((r) => setTimeout(r, 1000)); // 1 req/sec
      }

      const { data: all } = await admin
        .from('seo_url_index_status')
        .select('url, state, coverage_state, user_canonical, google_canonical, checked_at')
        .order('checked_at', { ascending: false })
        .limit(2000);
      const counts: Record<string, number> = {};
      for (const r of all || []) counts[r.state] = (counts[r.state] || 0) + 1;

      payload = {
        inspected,
        inspectError,
        batchSize,
        siteUrl: site,
        totalPublished: (articles || []).length,
        totalChecked: (all || []).length,
        remaining: Math.max(0, (articles || []).length - (all || []).length),
        counts,
        rows: all || [],
      };
    } else if (action === 'internal-links') {
      const siteOrigin = site!.replace(/\/$/, '');
      const { data: articles } = await admin
        .from('articles')
        .select('id, slug, title, content, published_at, category_id')
        .eq('published', true)
        .order('published_at', { ascending: false })
        .limit(2000);

      const bySlug = new Map<string, any>();
      for (const a of articles || []) bySlug.set(a.slug, a);

      const inbound = new Map<string, number>();
      const outbound = new Map<string, number>();
      for (const a of articles || []) {
        const targets = extractInternalSlugs(a.content || '').filter((s) => s !== a.slug && bySlug.has(s));
        outbound.set(a.slug, targets.length);
        for (const t of targets) inbound.set(t, (inbound.get(t) || 0) + 1);
      }

      const nodes = (articles || []).map((a: any) => ({
        slug: a.slug,
        title: a.title,
        url: `${siteOrigin}/article/${a.slug}`,
        inboundLinks: inbound.get(a.slug) || 0,
        outboundLinks: outbound.get(a.slug) || 0,
        publishedAt: a.published_at,
        categoryId: a.category_id,
      }));

      const orphans = nodes.filter((n) => n.inboundLinks === 0);
      const weak = nodes.filter((n) => n.inboundLinks > 0 && n.inboundLinks < 3);
      const deadEnds = nodes.filter((n) => n.outboundLinks === 0);
      const hubs = [...nodes].sort((a, b) => b.inboundLinks - a.inboundLinks).slice(0, 20);

      payload = {
        totalNodes: nodes.length,
        totalEdges: Array.from(outbound.values()).reduce((s, v) => s + v, 0),
        orphanCount: orphans.length,
        weakCount: weak.length,
        deadEndCount: deadEnds.length,
        orphans: orphans.slice(0, 100),
        weak: weak.slice(0, 100),
        deadEnds: deadEnds.slice(0, 100),
        hubs,
      };
    } else {
      return new Response(JSON.stringify({ error: 'Unknown action' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!skipCache) {
      const expires = new Date(Date.now() + 6 * 3600 * 1000).toISOString();
      await admin.from('gsc_insights_cache').upsert({ cache_key: cacheKey, payload, expires_at: expires }, { onConflict: 'cache_key' });
    }

    return new Response(JSON.stringify({ cached: false, ...payload }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    if (e instanceof GscSelectionRequired) {
      return new Response(JSON.stringify({ status: 'selection_required', candidates: e.candidates }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    console.error('gsc-performance error', e);
    return new Response(JSON.stringify({ error: e.message || String(e) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});