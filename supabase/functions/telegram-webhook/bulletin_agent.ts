/**
 * Bot 2 — @thebulletinbriefsbot: SEO & Ranking Operations bot.
 *
 * Reached through the shared telegram-webhook with `?bot=bulletin`.
 * It does NOT write new articles. It reads Google Search Console, finds
 * decaying and "striking distance" pages, proposes refreshes of EXISTING
 * articles and only applies them after an allow-listed admin taps a button.
 *
 * Guardrails (Google + AdSense safe):
 *  - slug / URL / canonical are never changed
 *  - facts, dates and numbers are never invented — only rewritten from the article
 *  - nothing goes live without a human tap
 *  - after an applied refresh the page is re-submitted for indexing
 */
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Output, streamText } from 'npm:ai';
import { z } from 'npm:zod';
import { createLovableAiGatewayProvider } from '../_shared/ai-gateway.ts';
import { deriveSecret, escapeHtml, parseJsonBlock, safeEqual, slugify } from '../_shared/tg.ts';
import { adminTelegramIds, aiKey, bulletinToken, connectorKey } from '../_shared/connector_keys.ts';
import { runEventPulse } from './event_pulse.ts';
import { CLUSTER_HELP, clusterPulse, handleClusterButton, handleClusterCommand } from './cluster_agent.ts';

import { sameInternalLinks } from './exam_link_lock.ts';
import { EXAM_HELP, examPulse, handleExamButton, handleExamCommand, handleExamPhoto } from './exam_agent.ts';
import { EXPLAINER_HELP, explainerPulse, handleExplainerButton, handleExplainerCommand, handleExplainerPhoto, isExplainerCallback } from './explainer_agent.ts';
import { STORY_HELP, handleStoryButton, handleStoryCommand, isStoryCallback, storyPulse } from './web_story_agent.ts';
import { CYCLE_COMMANDS, CYCLE_HELP, cyclePulse, handleCycleButton, handleCycleCommand, isCycleCallback, cycleCommandYear, type CycleDeps } from './cycle_agent.ts';
import { EXAM_CATEGORY_SLUGS, EXAM_PARENT_SLUGS } from './exam_rules.ts';
import { WEB3_HELP, handleWeb3Button, handleWeb3Command, web3WeekendPulse } from './web3_agent.ts';
import { handleHackathonReviewCallback, parseHackathonPayload, upsertAdminHackathon } from './hackathon_review.ts';
import { EVENT_TEMPLATE, MAX_EVENTS_PER_MESSAGE, bulkConfirmCard, eventReviewCard, handleEventBulkCallback, handleEventReviewCallback, isEventBulkCallback, isEventReviewCallback, normalizeBulkSource, parseEventPayload, summarizePendingEvents, upsertGlobalEvent } from './global_event_review.ts';
import { EVENT_UPLOAD_PROMPT, importEventRows, isEventJsonDocument, parseEventFile, readTelegramJsonText, shouldPromptForEventUpload } from './event_file_intake.ts';
import { HACKATHON_UPLOAD_HEADING, MAX_HACKATHON_FILE_RECORDS, importHackathonRows, isHackathonFile, isHackathonUploadRequest, parseHackathonFile } from './hackathon_file_intake.ts';
const SITE_URL = 'https://www.thebulletinbriefs.in';
const GSC_SITE = 'https://www.thebulletinbriefs.in/';
const GSC_GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
const AI_MODEL = 'google/gemini-3.8-flash';
const SEMRUSH_GATEWAY = 'https://connector-gateway.lovable.dev/semrush';
const SEMRUSH_DB = 'in';
const OUR_DOMAIN = 'thebulletinbriefs.in';
const GAP_RIVALS = ['jagranjosh.com', 'adda247.com', 'clearias.com'];

const HELP = [
  '📈 <b>TheBulletinBriefs SEO Bot</b>',
  '',
  '/status — last 7 days vs previous 7',
  '/striking — pages at position 4–15 ready for page 1',
  '/ctr — new titles for page-1 articles that get seen but not clicked (1-tap apply)',
  '/decay — pages losing clicks',
  '/refresh &lt;slug or link&gt; — propose a refresh for one article',
  '/audit — quick SEO hygiene check',
  '/grow — what to do next to grow traffic',
  '/gaps [domain] — easy keywords competitors rank for but we don’t (Semrush)',
  '/hackathon — submit or update a verified hackathon listing with JSON, or attach a hackathons .json file (up to 100)',
  '/event — upload a global-events JSON file for private review; inline JSON also works',
  '/events — upload an events JSON file; duplicates are skipped and new events wait for approval',
  '/approve_all — publish all upcoming pending events after a confirm tap',
  '/events_review — pending events by source + the next 5 review cards',
  '/events_approve_all [source] — publish all pending upcoming events (asks to confirm)',
  '/events_reject_all [source] — archive all pending events (asks to confirm)',
  '/event_pulse — fetch new verified tech conferences now (also runs every Sunday); publish with one tap',
  '',
  '/scan — find one article that needs real changes now (also runs automatically every 2 hours).',
  'A daily pulse arrives at 8:00 AM IST. Nothing changes on the site until you tap a button.',
  '',
  CLUSTER_HELP,
  '',
  EXAM_HELP,
  '',
  EXPLAINER_HELP,
  '',
  STORY_HELP,
  '',
  CYCLE_HELP,
  '',
  WEB3_HELP,
].join('\n');

const BOT_COMMANDS = [
  { command: 'status', description: 'Compare Search Console clicks for the last 7 days' },
  { command: 'striking', description: 'Find pages close to the first page of search' },
  { command: 'ctr', description: 'Review page titles with low click-through rates' },
  { command: 'decay', description: 'Find pages losing search clicks' },
  { command: 'refresh', description: 'Suggest an update for an existing article' },
  { command: 'audit', description: 'Check older pages for common SEO issues' },
  { command: 'grow', description: 'Get a Search Console growth plan' },
  { command: 'gaps', description: 'Find competitor keyword opportunities' },
  { command: 'scan', description: 'Find one article that may need a refresh' },
  { command: 'pulse', description: 'Send the latest daily performance pulse' },
  { command: 'hackathon', description: 'Add hackathon listings: paste JSON or attach a .json file' },
  { command: 'event', description: 'Upload events JSON for private review; inline JSON also works' },
  { command: 'events', description: 'Upload an events JSON file for private review' },
  { command: 'approve_all', description: 'Confirm publishing all upcoming pending events' },
  { command: 'events_review', description: 'See pending global events and review them' },
  { command: 'events_approve_all', description: 'Publish all pending upcoming events' },
  { command: 'events_reject_all', description: 'Decline all pending events' },
  { command: 'event_pulse', description: 'Fetch new tech conferences for one-tap review' },
  { command: 'exam', description: 'Manage exam-topic article drafts' },
  { command: 'explainer', description: 'Manage how-it-works explainer drafts' },
  { command: 'story', description: 'Get a free Web Story card for a published article' },
  ...CYCLE_COMMANDS,
  { command: 'cluster', description: 'Manage technology topic drafts' },
  { command: 'web3', description: 'Manage Web3 article reviews' },
  { command: 'help', description: 'Show bot commands and guidance' },
];

let commandMenuSyncedAt = 0;

function ok(body: Record<string, unknown> = { ok: true }) {
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
}

async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${await bulletinToken()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.ok === false) console.error(`bulletin ${method} failed [${res.status}]:`, JSON.stringify(json));
  return json?.result ?? null;
}

const send = (chatId: number | string, text: string, extra: Record<string, unknown> = {}) =>
  tg('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });

function admins(): Promise<string[]> {
  return adminTelegramIds();
}

async function ensureCommandMenu() {
  if (Date.now() - commandMenuSyncedAt < 12 * 60 * 60 * 1000) return;
  const result = await tg('setMyCommands', { commands: BOT_COMMANDS });
  if (result === true) commandMenuSyncedAt = Date.now();
}

async function handleHackathonCommand(supabase: SupabaseClient, chatId: number, payload: string) {
  if (!payload.trim()) {
    const { count, error } = await supabase.from('hackathons').select('id', { count: 'exact', head: true })
      .eq('status', 'published').eq('is_verified', true);
    const template = JSON.stringify({
      title: 'Event title',
      organizer_name: 'Organizer name',
      official_url: 'https://example.com/register',
      mode: 'online',
      registration_deadline: 'YYYY-MM-DDTHH:mm:ssZ',
      event_start_date: 'YYYY-MM-DDTHH:mm:ssZ',
      event_end_date: 'YYYY-MM-DDTHH:mm:ssZ',
      tech_themes: ['AI/ML'],
      prize_pool_inr: 100000,
      eligibility_type: 'open_to_all',
      short_description: 'A brief, factual event description.',
      full_description: 'Optional event details from the official source.',
    }, null, 2);
    await send(chatId, [
      `<b>${HACKATHON_UPLOAD_HEADING}</b>`,
      `Live verified listings: <b>${error ? 'count unavailable' : count ?? 0}</b>`,
      '',
      'Send one event as <code>/hackathon { ... }</code>, paste a JSON object, or send an array of event objects.',
      'Required: title, organizer_name, official_url, mode, registration_deadline, event_start_date, event_end_date. In-person and hybrid events also need city and state.',
      'Optional: tech_themes, prize_pool_inr, eligibility_type, short_description, full_description. Replace the date placeholders with ISO dates.',
      'A valid admin submission is published immediately. Updates matched by id, slug, or official_url keep the existing page link.',
      '',
      `📎 <b>File upload:</b> attach a .json file (an array of up to ${MAX_HACKATHON_FILE_RECORDS} hackathons) with the caption <code>/hackathon</code>, or reply to this message with the file. New listings go live; listings that already exist and finished hackathons are skipped.`,
      '',
      `<pre><code>${escapeHtml(template)}</code></pre>`,
    ].join('\n'));
    return;
  }

  const parsed = parseHackathonPayload(payload.trim());
  if (!parsed.ok) {
    await send(chatId, `❌ ${escapeHtml(parsed.reason)}\n\nUse /hackathon with no arguments to see the template.`);
    return;
  }

  for (const eventData of parsed.events) {
    const result = await upsertAdminHackathon(supabase, eventData);
    if (!result.ok) {
      await send(chatId, `❌ <b>Hackathon not saved</b>\n${escapeHtml(result.reason)}`);
      continue;
    }
    const event = result.event;
    const mode = event.mode === 'in_person' ? 'In person' : event.mode === 'hybrid' ? 'Hybrid' : 'Online';
    const location = event.mode === 'online' ? 'Online' : [event.city, event.state].filter(Boolean).join(', ');
    const prize = event.prize_pool_inr === null ? 'Not provided' : `₹${new Intl.NumberFormat('en-IN').format(event.prize_pool_inr)}`;
    const liveUrl = `${SITE_URL}/hackathons/${result.slug}`;
    await send(chatId, [
      `<b>${result.action === 'created' ? '🆕 Created' : '🔄 Updated'} · ${escapeHtml(event.title)}</b>`,
      `Organizer: ${escapeHtml(event.organizer_name)}`,
      `Format: ${escapeHtml(mode)} · ${escapeHtml(location)}`,
      `Registration deadline: ${escapeHtml(event.registration_deadline)}`,
      `Prize pool: ${escapeHtml(prize)}`,
      `<a href="${escapeHtml(liveUrl)}">View live listing</a>`,
    ].join('\n'));
  }
}

async function handleEventCommand(supabase: SupabaseClient, chatId: number, payload: string) {
  if (!payload.trim()) {
    const { count: pending } = await supabase.from('global_events').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    const { count: live } = await supabase.from('global_events').select('id', { count: 'exact', head: true })
      .eq('status', 'published').eq('is_verified', true);
    await send(chatId, [
      '<b>🌍 Global events</b>',
      `Live: <b>${live ?? 0}</b> · Waiting for review: <b>${pending ?? 0}</b>`,
      '',
      `Send <code>/event { ... }</code> or <code>/event [ ... ]</code> (up to ${MAX_EVENTS_PER_MESSAGE} events).`,
      'Required: title, event_type, format, organizer_name, official_url, starts_at, timezone. In-person and hybrid also need country_code and city_name.',
      'event_type: hackathon, competition, workshop, conference, campus_festival, research_event, career_opportunity, other.',
      'New events wait for Approve / Decline. Matches by source_identity + source_event_id, slug, or official_url update the existing listing and keep its link.',
      '',
      `<pre><code>${escapeHtml(JSON.stringify(EVENT_TEMPLATE, null, 2))}</code></pre>`,
    ].join('\n'));
    return;
  }
  const parsed = parseEventPayload(payload);
  if (!parsed.ok) {
    await send(chatId, `❌ ${escapeHtml(parsed.reason)}\n\nUse /event with no arguments to see the template.`);
    return;
  }
  for (const raw of parsed.data) {
    const result = await upsertGlobalEvent(supabase, raw);
    if (!result.ok) {
      await send(chatId, `❌ <b>Event not saved</b>\n${escapeHtml(result.reason)}`);
      continue;
    }
    const card = eventReviewCard(result);
    await send(chatId, card.text, card.reply_markup ? { reply_markup: card.reply_markup } : {});
  }
}

async function handleEventsReview(supabase: SupabaseClient, chatId: number) {
  const summary = await summarizePendingEvents(supabase);
  if (!summary.total) { await send(chatId, '✅ No global events are waiting for review.'); return; }
  await send(chatId, [
    `<b>🌍 Pending events: ${summary.total}</b> (${summary.upcoming} upcoming)`,
    ...summary.bySource.map((s) => `• <code>${escapeHtml(s.source)}</code>: ${s.total} (${s.upcoming} upcoming)`),
    '',
    'Bulk: <code>/events_approve_all [source]</code> or <code>/events_reject_all [source]</code>',
  ].join('\n'));
  const { data } = await supabase.from('global_events').select('id, title, organizer_name, starts_at, official_url')
    .eq('status', 'pending').gte('starts_at', new Date().toISOString()).order('starts_at').limit(5);
  for (const row of data ?? []) {
    await send(chatId, [
      `<b>${escapeHtml(row.title)}</b>`,
      `${escapeHtml(row.organizer_name ?? '')}`,
      `Starts: ${escapeHtml(String(row.starts_at).slice(0, 16).replace('T', ' '))} UTC`,
      `<a href="${escapeHtml(row.official_url)}">Official page</a>`,
    ].join('\n'), { reply_markup: { inline_keyboard: [[
      { text: '✅ Approve', callback_data: `evpub:${row.id}` },
      { text: '❌ Decline', callback_data: `evrej:${row.id}` },
    ]] } });
  }
}

async function handleHackathonFile(supabase: SupabaseClient, chatId: number, text: string) {
  const parsed = parseHackathonFile(text);
  if (!parsed.ok) { await send(chatId, `❌ ${escapeHtml(parsed.reason)}`); return; }
  await send(chatId, `⏳ Checking ${parsed.data.length} hackathon${parsed.data.length === 1 ? '' : 's'} for duplicates…`);
  const summary = await importHackathonRows(supabase, parsed.data, new Date(), async (done) => {
    await send(chatId, `⏳ Checked ${done}/${parsed.data.length} hackathons. If interrupted, re-upload the same file; duplicates are skipped.`);
  });
  const shown = summary.listings.slice(0, 15);
  await send(chatId, [
    '<b>🎪 Hackathon upload complete</b>',
    `New live listings: <b>${summary.created}</b>`,
    `Already listed (skipped, not changed): <b>${summary.duplicates}</b>`,
    `Finished hackathons skipped: <b>${summary.ended}</b>`,
    `Invalid or failed: <b>${summary.invalid}</b>`,
    ...summary.errors.map((reason) => `• ${escapeHtml(reason).slice(0, 350)}`),
    ...(shown.length ? ['', ...shown.map((l) => `• <a href="${escapeHtml(`${SITE_URL}/hackathons/${l.slug}`)}">${escapeHtml(l.title)}</a>`)] : []),
    ...(summary.listings.length > shown.length ? [`…and ${summary.listings.length - shown.length} more on ${SITE_URL}/hackathons`] : []),
    ...(summary.duplicates ? ['', 'To change a listing that already exists, paste its JSON with <code>/hackathon { ... }</code>.'] : []),
  ].join('\n'));
}

async function handleEventFile(supabase: SupabaseClient, chatId: number, document: Record<string, unknown>, forHackathons = false) {
  const file = await readTelegramJsonText(document, tg, await bulletinToken());
  if (!file.ok) { await send(chatId, `❌ ${escapeHtml(file.reason)}`); return; }
  // A file sent for hackathons, or written in the hackathon format, never enters the events review queue.
  const asHackathons = parseHackathonFile(file.text);
  if (forHackathons || (asHackathons.ok && isHackathonFile(asHackathons.data))) {
    await send(chatId, '📥 Reading your hackathons file. New listings go live; existing ones are left unchanged.');
    await handleHackathonFile(supabase, chatId, file.text);
    return;
  }
  await send(chatId, '📥 Reading your events file. All new listings will stay private until approval.');
  const parsed = parseEventFile(file.text);
  if (!parsed.ok) { await send(chatId, `❌ ${escapeHtml(parsed.reason)}`); return; }
  await send(chatId, `⏳ Checking ${parsed.data.length} events, locations and duplicates…`);
  const summary = await importEventRows(supabase, parsed.data, new Date(), async (done) => {
    await send(chatId, `⏳ Checked ${done}/${parsed.data.length} events. If interrupted, re-upload the same file; duplicates are skipped.`);
  });
  await send(chatId, [
    '<b>📥 Event upload complete</b>',
    `New private listings: <b>${summary.created}</b>`,
    `Duplicates skipped: <b>${summary.duplicates}</b>`,
    `Past/cancelled skipped: <b>${summary.skipped}</b>`,
    `Invalid or failed: <b>${summary.invalid}</b>`,
    ...summary.errors.map((reason) => `• ${escapeHtml(reason).slice(0, 350)}`),
    '',
    'Nothing new is public yet. Send <code>/events_review</code> to review or <code>/approve_all</code> to publish all upcoming pending events after confirmation.',
  ].join('\n'));
}

async function handleEventsBulk(supabase: SupabaseClient, chatId: number, action: 'pub' | 'rej', arg: string) {
  const source = normalizeBulkSource(arg);
  if (!source) { await send(chatId, '❌ Source name must be under 50 characters, without % _ , ( ).'); return; }
  const card = bulkConfirmCard(action, source, await summarizePendingEvents(supabase, source));
  await send(chatId, card.text, card.reply_markup ? { reply_markup: card.reply_markup } : {});
}

// ---------------- Data sources ----------------

function day(offset: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

async function gsc(body: Record<string, unknown>): Promise<any[]> {
  const res = await fetch(`${GSC_GATEWAY}/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await connectorKey('lovable')}`,
      'X-Connection-Api-Key': await connectorKey('gsc'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Search Console ${res.status}: ${text.slice(0, 200)}`);
  return JSON.parse(text)?.rows ?? [];
}

function totals(rows: any[]) {
  let clicks = 0, imp = 0, pos = 0;
  for (const r of rows) { clicks += r.clicks; imp += r.impressions; pos += r.position * r.impressions; }
  return { clicks, imp, ctr: imp ? clicks / imp : 0, pos: imp ? pos / imp : 0 };
}

const pct = (a: number, b: number) => (b ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : 'new');
const slugOf = (url: string) => decodeURIComponent(url.replace(/[?#].*$/, '').replace(/\/$/, '').split('/').pop() ?? '');

async function pageRows(start: string, end: string, limit = 500) {
  return gsc({ startDate: start, endDate: end, dimensions: ['page'], rowLimit: limit });
}

async function articlesBySlug(supabase: SupabaseClient, slugs: string[]) {
  if (!slugs.length) return new Map<string, any>();
  const { data } = await supabase.from('articles').select('id, slug, title, updated_at, published_at')
    .in('slug', slugs.slice(0, 200)).eq('published', true);
  return new Map((data ?? []).map((a: any) => [a.slug, a]));
}

async function striking(supabase: SupabaseClient, n = 5) {
  const rows = (await pageRows(day(29), day(2)))
    .filter((r) => r.position >= 4 && r.position <= 15 && r.impressions >= 50)
    .sort((a, b) => b.impressions - a.impressions);
  const map = await articlesBySlug(supabase, rows.map((r) => slugOf(r.keys[0])));
  return rows.filter((r) => map.has(slugOf(r.keys[0]))).slice(0, n).map((r) => ({ ...r, article: map.get(slugOf(r.keys[0])) }));
}

async function decay(supabase: SupabaseClient, n = 5) {
  const [now, prev] = await Promise.all([pageRows(day(29), day(2)), pageRows(day(57), day(30))]);
  const cur = new Map(now.map((r) => [r.keys[0], r]));
  const losers = prev
    .filter((p) => p.clicks >= 5)
    .map((p) => ({ url: p.keys[0], before: p.clicks, after: cur.get(p.keys[0])?.clicks ?? 0, pos: cur.get(p.keys[0])?.position ?? null }))
    .filter((r) => r.after < r.before * 0.75)
    .sort((a, b) => (b.before - b.after) - (a.before - a.after));
  const map = await articlesBySlug(supabase, losers.map((r) => slugOf(r.url)));
  return losers.filter((r) => map.has(slugOf(r.url))).slice(0, n).map((r) => ({ ...r, article: map.get(slugOf(r.url)) }));
}

// ---------------- Semrush (optional enrichment — never blocks the bot) ----------------

let semrushQuotaHit = false;

async function semrush(path: string, params: Record<string, string>, many = false): Promise<Record<string, string>[]> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${SEMRUSH_GATEWAY}${path}?${qs}`, {
    headers: {
      Authorization: `Bearer ${await connectorKey('lovable')}`,
      'X-Connection-Api-Key': await connectorKey('semrush'),
      ...(many ? { 'Allow-Limit-Offset': 'true' } : {}),
    },
  });
  const text = await res.text();
  if (text.includes('LIMIT EXCEEDED')) { semrushQuotaHit = true; throw new Error('Semrush quota exhausted'); }
  if (!res.ok) throw new Error(`Semrush ${res.status}: ${text.slice(0, 200)}`);
  const data = JSON.parse(text)?.data;
  const cols: string[] = data?.columnNames ?? [];
  return (data?.rows ?? []).map((r: string[]) => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
}

const num = (v: unknown) => Number(v ?? 0) || 0;

/** CPC + volume for a batch of phrases (one API call). */
async function semrushMetrics(phrases: string[]): Promise<Map<string, { vol: number; cpc: number; kd: number }>> {
  const list = [...new Set(phrases.map((p) => p.toLowerCase().trim()).filter(Boolean))].slice(0, 100);
  if (!list.length) return new Map();
  const rows = await semrush('/keywords/phrase_these', {
    phrase: list.join(';'), database: SEMRUSH_DB, export_columns: 'Ph,Nq,Cp,Kd',
  }, true).catch((e) => { console.error(e); return []; });
  return new Map(rows.map((r) => [String(r['Keyword']).toLowerCase(),
    { vol: num(r['Search Volume']), cpc: num(r['CPC']), kd: num(r['Keyword Difficulty Index'] ?? r['Keyword Difficulty']) }]));
}

/** Real questions + easy related phrases searchers use for a keyword. */
async function semrushIntel(phrase: string) {
  const [questions, related, metrics] = await Promise.all([
    semrush('/keywords/phrase_questions', { phrase, database: SEMRUSH_DB, export_columns: 'Ph,Nq,Kd' }).catch(() => []),
    semrush('/keywords/phrase_related', { phrase, database: SEMRUSH_DB, export_columns: 'Ph,Nq,Kd' }).catch(() => []),
    semrushMetrics([phrase]),
  ]);
  return {
    phrase,
    metric: metrics.get(phrase.toLowerCase()) ?? null,
    questions: questions.filter((r) => num(r['Search Volume']) >= 10).slice(0, 8).map((r) => String(r['Keyword'])),
    related: related.filter((r) => num(r['Keyword Difficulty Index']) < 35 && num(r['Search Volume']) >= 50)
      .slice(0, 8).map((r) => String(r['Keyword'])),
  };
}

async function topQueryPerPage(): Promise<Map<string, string>> {
  const rows = await gsc({ startDate: day(29), endDate: day(2), dimensions: ['page', 'query'], rowLimit: 5000 }).catch(() => []);
  const best = new Map<string, { q: string; imp: number }>();
  for (const r of rows) {
    const slug = slugOf(r.keys[0]);
    if (!best.has(slug) || best.get(slug)!.imp < r.impressions) best.set(slug, { q: r.keys[1], imp: r.impressions });
  }
  return new Map([...best].map(([k, v]) => [k, v.q]));
}

// ---------------- Firecrawl (second-tier backup — never blocks the bot) ----------------

const FIRECRAWL_GATEWAY = 'https://connector-gateway.lovable.dev/firecrawl/v2';

async function firecrawlSearch(query: string, opts: Record<string, unknown> = {}): Promise<{ url: string; title: string; description: string }[]> {
  const res = await fetch(`${FIRECRAWL_GATEWAY}/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await connectorKey('lovable')}`,
      'X-Connection-Api-Key': await connectorKey('firecrawl'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, limit: 10, country: 'IN', ...opts }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Firecrawl ${res.status}: ${text.slice(0, 200)}`);
  const d = JSON.parse(text)?.data;
  const list = Array.isArray(d) ? d : (d?.web ?? []);
  return list.map((r: any) => ({ url: String(r.url ?? ''), title: String(r.title ?? ''), description: String(r.description ?? '') }))
    .filter((r: any) => r.url && r.title);
}

const STOP = new Set('the a an of for in on to and or with is are 2024 2025 2026 how what when why check out here know all your new latest'.split(' '));
const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));

type GapTier = 'semrush' | 'firecrawl' | 'gsc';

async function gapsSemrush(rivals: string[]) {
  semrushQuotaHit = false;
  const found = new Map<string, { kw: string; rival: string; pos: number; vol: number; cpc: number; kd: number }>();
  let errors = 0;
  for (const rival of rivals) {
    const rows = await semrush('/domains/domain_domains', {
      domains: `+|or|${rival}|-|or|${OUR_DOMAIN}`, database: SEMRUSH_DB,
      export_columns: 'Ph,P0,P1,Nq,Cp,Kd', display_limit: '200', display_sort: 'nq_desc',
    }, true).catch((e) => { console.error(e); errors++; return []; });
    for (const r of rows) {
      const kw = String(r['Keyword']);
      const pos = num(r[rival]), ours = num(r[OUR_DOMAIN]), vol = num(r['Search Volume']);
      const kd = num(r['Keyword Difficulty']), cpc = num(r['CPC']);
      if (pos < 1 || pos > 10 || ours > 0 || kd >= 35 || vol < 1000) continue;
      if (!found.has(kw) || found.get(kw)!.vol < vol) found.set(kw, { kw, rival, pos, vol, cpc, kd });
    }
  }
  if (semrushQuotaHit || errors === rivals.length) return null; // fall through to Firecrawl
  const top = [...found.values()].sort((a, b) => b.vol * (1 + 10 * b.cpc) - a.vol * (1 + 10 * a.cpc)).slice(0, 8);
  return [
    '🎯 <b>Keyword gaps — via Semrush (India)</b>',
    '<i>Rival ranks top 10 · we don’t rank · difficulty &lt; 35 · 1,000+ searches/month</i>',
    '',
    ...(top.length ? top.map((g, i) => `${i + 1}. <b>${escapeHtml(g.kw)}</b>\n   ${g.vol.toLocaleString('en-IN')} searches · KD ${g.kd} · CPC $${g.cpc.toFixed(2)} · ${escapeHtml(g.rival)} #${g.pos}`)
      : ['✅ No easy gaps found right now.']),
  ];
}

async function gapsFirecrawl(supabase: SupabaseClient, rivals: string[]) {
  const results = (await Promise.all(rivals.map((r) =>
    firecrawlSearch(`site:${r}`, { tbs: 'qdr:w', limit: 15 }).then((x) => x.map((y) => ({ ...y, rival: r })))
      .catch((e) => { console.error(e); return null; }),
  )));
  if (results.every((r) => r === null)) return null; // fall through to GSC
  const { data: ours } = await supabase.from('articles').select('title').eq('published', true)
    .order('published_at', { ascending: false }).limit(1500);
  const ourSets = (ours ?? []).map((a: any) => words(String(a.title)));
  const covered = (t: string) => {
    const w = words(t);
    if (w.size < 3) return true;
    return ourSets.some((o) => { let hit = 0; for (const x of w) if (o.has(x)) hit++; return hit / w.size >= 0.6; });
  };
  const gaps = results.flat().filter((r): r is NonNullable<typeof r> => !!r && !covered(r.title));
  const uniq = [...new Map(gaps.map((g) => [g.title.toLowerCase(), g])).values()].slice(0, 8);
  return [
    '📡 <b>Competitor gaps — via Firecrawl</b>',
    '<i>Topics rivals published this week that we haven’t covered</i>',
    '',
    ...(uniq.length ? uniq.map((g, i) => `${i + 1}. <b>${escapeHtml(g.title.slice(0, 120))}</b>\n   ${escapeHtml(g.rival)} · <a href="${escapeHtml(g.url)}">source</a>`)
      : ['✅ We already cover what rivals published this week.']),
  ];
}

async function gapsGsc() {
  const rows = await gsc({ startDate: day(29), endDate: day(2), dimensions: ['query', 'page'], rowLimit: 2000 });
  const gaps = rows.filter((r) => r.impressions >= 50 && r.position >= 8 && r.position <= 25 && r.clicks <= 1)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 8);
  return [
    '🎯 <b>Impression gaps — via Google Search Console</b>',
    '<i>Google shows us on page 2 for these searches but we get almost no clicks. Add a clear heading + quick answer for each.</i>',
    '',
    ...(gaps.length ? gaps.map((g, i) => `${i + 1}. <b>${escapeHtml(g.keys[0])}</b>\n   ${g.impressions} impressions · pos ${g.position.toFixed(1)} · add to <code>${escapeHtml(slugOf(g.keys[1]) || 'home')}</code>`)
      : ['✅ No impression gaps found right now.']),
  ];
}

async function cmdGaps(supabase: SupabaseClient, chatId: number | string, domainArg: string) {
  const rivals = domainArg
    ? [domainArg.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')]
    : GAP_RIVALS;
  if (!rivals.every((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))) { await send(chatId, 'Usage: /gaps or /gaps example.com'); return; }
  await send(chatId, `🔎 Checking ${rivals.join(', ')}…`);
  // Cascade: Semrush → Firecrawl → Search Console. Each tier failing silently moves to the next.
  let tier: GapTier = 'semrush';
  let lines = await gapsSemrush(rivals).catch(() => null);
  if (!lines) { tier = 'firecrawl'; lines = await gapsFirecrawl(supabase, rivals).catch(() => null); }
  if (!lines) { tier = 'gsc'; lines = await gapsGsc(); }
  const note = tier === 'semrush' ? '' : tier === 'firecrawl'
    ? 'ℹ️ Semrush unavailable (quota) — used Firecrawl backup.'
    : 'ℹ️ Semrush and Firecrawl unavailable — used Search Console backup.';
  await send(chatId, [...(note ? [note, ''] : []), ...lines, '',
    'To write one, send me the official source text and I’ll prepare a private draft. Skip anything off-topic for your site.'].join('\n'),
    { disable_web_page_preview: true });
}

// ---------------- AI ----------------

async function ai(system: string, user: string): Promise<string> {
  const gateway = createLovableAiGatewayProvider(await aiKey());
  const result = streamText({ model: gateway(AI_MODEL), system, prompt: user });
  return result.text;
}

const GUARDRAILS = `Rules you must follow (Google helpful-content + AdSense policy):
- Never change the URL/slug. Never invent facts, dates, numbers, vacancies, names or links.
- Only reorganise, clarify and update wording using facts already in the article.
- Write for people first: no keyword stuffing, no clickbait that the article does not deliver.
- Keep it original; never copy competitors. Keep ad-friendly, non-sensational tone.`;

// ---------------- Commands ----------------

async function cmdStatus(chatId: number | string) {
  const [cur, prev, top] = await Promise.all([
    gsc({ startDate: day(8), endDate: day(2), dimensions: ['date'] }),
    gsc({ startDate: day(15), endDate: day(9), dimensions: ['date'] }),
    pageRows(day(8), day(2), 5),
  ]);
  const a = totals(cur), b = totals(prev);
  const lines = [
    '📊 <b>Last 7 days</b> (vs previous 7)',
    `Clicks: <b>${a.clicks}</b> (${pct(a.clicks, b.clicks)})`,
    `Impressions: <b>${a.imp}</b> (${pct(a.imp, b.imp)})`,
    `CTR: <b>${(a.ctr * 100).toFixed(2)}%</b> · Avg position: <b>${a.pos.toFixed(1)}</b>`,
    '',
    '🏆 <b>Top pages</b>',
    ...top.map((r, i) => `${i + 1}. ${escapeHtml(slugOf(r.keys[0]) || 'home')} — ${r.clicks} clicks, pos ${r.position.toFixed(1)}`),
  ];
  await send(chatId, lines.join('\n'));
}

async function cmdStriking(supabase: SupabaseClient, chatId: number | string) {
  const list = await striking(supabase);
  if (!list.length) return send(chatId, '🎯 No striking-distance articles right now.');
  await send(chatId, [
    '🎯 <b>Striking distance</b> (position 4–15, last 28 days)',
    ...list.map((r, i) => `${i + 1}. ${escapeHtml(r.article.title)}\n   pos ${r.position.toFixed(1)} · ${r.impressions} impressions · CTR ${(r.ctr * 100).toFixed(1)}%`),
  ].join('\n'), {
    reply_markup: { inline_keyboard: list.map((r, i) => [{ text: `🔧 Refresh #${i + 1}`, callback_data: `rf:${r.article.id}` }]) },
  });
}

async function cmdDecay(supabase: SupabaseClient, chatId: number | string) {
  const list = await decay(supabase);
  if (!list.length) return send(chatId, '📉 No articles are losing traffic. 👍');
  await send(chatId, [
    '📉 <b>Losing clicks</b> (last 28 days vs previous 28)',
    ...list.map((r, i) => `${i + 1}. ${escapeHtml(r.article.title)}\n   ${r.before} → ${r.after} clicks${r.pos ? ` · pos ${r.pos.toFixed(1)}` : ''}`),
  ].join('\n'), {
    reply_markup: { inline_keyboard: list.map((r, i) => [{ text: `🔧 Refresh #${i + 1}`, callback_data: `rf:${r.article.id}` }]) },
  });
}

async function cmdAudit(supabase: SupabaseClient, chatId: number | string) {
  const { data } = await supabase.from('articles')
    .select('id, title, meta_title, meta_description, content, image_url, updated_at')
    .eq('published', true).order('published_at', { ascending: false }).limit(500);
  const rows = data ?? [];
  const noMeta = rows.filter((a: any) => !a.meta_description);
  const longTitle = rows.filter((a: any) => (a.meta_title ?? a.title ?? '').length > 60);
  const thin = rows.filter((a: any) => String(a.content ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length < 300);
  const noImage = rows.filter((a: any) => !a.image_url);
  const stale = rows.filter((a: any) => Date.now() - new Date(a.updated_at).getTime() > 180 * 864e5);
  await send(chatId, [
    `🩺 <b>SEO audit</b> — latest ${rows.length} published articles`,
    `• Missing meta description: <b>${noMeta.length}</b>`,
    `• Title longer than 60 chars: <b>${longTitle.length}</b>`,
    `• Thin content (&lt;300 words, AdSense risk): <b>${thin.length}</b>`,
    `• No lead image: <b>${noImage.length}</b>`,
    `• Not updated in 6+ months: <b>${stale.length}</b>`,
    '',
    thin.length ? `Thin examples:\n${thin.slice(0, 3).map((a: any) => `– ${escapeHtml(a.title)}`).join('\n')}` : '',
  ].filter(Boolean).join('\n'));
}

async function cmdGrow(supabase: SupabaseClient, chatId: number | string) {
  await tg('sendChatAction', { chat_id: chatId, action: 'typing' });
  const [cur, prev, queries, strike, dec] = await Promise.all([
    gsc({ startDate: day(29), endDate: day(2), dimensions: ['date'] }),
    gsc({ startDate: day(57), endDate: day(30), dimensions: ['date'] }),
    gsc({ startDate: day(29), endDate: day(2), dimensions: ['query'], rowLimit: 40 }),
    striking(supabase, 8),
    decay(supabase, 8),
  ]);
  const data = {
    last28: totals(cur), prev28: totals(prev),
    topQueries: queries.map((q) => ({ q: q.keys[0], clicks: q.clicks, imp: q.impressions, pos: +q.position.toFixed(1) })),
    striking: strike.map((s) => ({ title: s.article.title, pos: +s.position.toFixed(1), imp: s.impressions })),
    decaying: dec.map((d) => ({ title: d.article.title, before: d.before, after: d.after })),
  };
  const out = parseJsonBlock(await ai(
    `You are the SEO growth lead for TheBulletinBriefs (Indian news + government exam portal, monetised with Google AdSense).
${GUARDRAILS}
Prefer refreshing and interlinking existing pages over mass-producing new ones. Spot topic clusters from queries where a new, genuinely useful page is missing.
Return JSON: {"summary":"1-2 sentences","actions":[{"title":"short","why":"data-backed reason","how":"concrete step"}]} with exactly 5 actions ordered by expected traffic gain.`,
    JSON.stringify(data),
  ));
  if (!out?.actions?.length) return send(chatId, '⚠️ Could not build a growth plan right now.');
  await send(chatId, [
    '🚀 <b>Growth plan</b>',
    escapeHtml(String(out.summary ?? '')),
    '',
    ...out.actions.slice(0, 5).map((a: any, i: number) =>
      `<b>${i + 1}. ${escapeHtml(String(a.title))}</b>\n${escapeHtml(String(a.why))}\n➡️ ${escapeHtml(String(a.how))}`),
  ].join('\n'));
}

// ---------------- Refresh engine ----------------

function geoChecklist(g: any): string {
  if (!g || typeof g !== 'object') return '';
  const mark = (ok: boolean) => (ok ? '✅' : '➖');
  return [
    '<b>GEO checklist:</b>',
    `${mark(!!g.quick_answer)} Quick answer box`,
    `${mark(!!g.facts_table)} Key facts table`,
    `${mark(Number(g.question_headings) > 0)} Question headings (${Number(g.question_headings) || 0})`,
    `${mark(Number(g.faq_count) > 0)} FAQs (${Number(g.faq_count) || 0})`,
    `${mark(!!g.source_attribution)} Official source named`,
  ].join('\n');
}

// ---------------- Exam-article link lock ----------------
// Internal links in exam articles are placed by hand; the bot must never add, remove or change them.

export async function isExamArticle(supabase: SupabaseClient, art: { id: string; category_id?: string | null }): Promise<boolean> {
  const { data: link } = await supabase.from('exam_article_links').select('id').eq('article_id', art.id).limit(1);
  if (link?.length) return true;
  if (!art.category_id) return false;
  const { data: cat } = await supabase.from('categories').select('slug, parent_id').eq('id', art.category_id).maybeSingle();
  if (!cat) return false;
  if (EXAM_CATEGORY_SLUGS.has(cat.slug)) return true;
  if (cat.parent_id) {
    const { data: parent } = await supabase.from('categories').select('slug').eq('id', cat.parent_id).maybeSingle();
    if (parent && EXAM_PARENT_SLUGS.has(parent.slug)) return true;
  }
  return false;
}

async function proposeRefresh(
  supabase: SupabaseClient,
  chatId: number | string,
  ref: string,
  sourceMessageId: number | null = null,
  opts: { auto?: boolean; reason?: string } = {},
): Promise<boolean> {
  const slug = slugOf(ref.trim());
  const query = supabase.from('articles').select('id, slug, title, meta_title, meta_description, content, category_id, published_at, updated_at');
  const { data: art } = /^[0-9a-f-]{36}$/i.test(slug) ? await query.eq('id', slug).maybeSingle() : await query.eq('slug', slug).maybeSingle();
  if (!art) { if (!opts.auto) await send(chatId, `❓ No article found for <code>${escapeHtml(slug)}</code>.`); return false; }

  if (!opts.auto) {
    await tg('sendChatAction', { chat_id: chatId, action: 'typing' });
    await send(chatId, `🔍 Analysing <b>${escapeHtml(art.title)}</b>…`);
  }

  const [queries, relatedRes] = await Promise.all([
    gsc({
      startDate: day(29), endDate: day(2), dimensions: ['query'], rowLimit: 25,
      dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'contains', expression: `/${art.slug}` }] }],
    }).catch(() => []),
    art.category_id
      ? supabase.from('articles').select('slug, title').eq('published', true).eq('category_id', art.category_id)
          .neq('id', art.id).order('published_at', { ascending: false }).limit(6)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const qList = queries.map((q) => `${q.keys[0]} (pos ${q.position.toFixed(1)}, ${q.impressions} imp, ${q.clicks} clicks)`);
  const examLocked = await isExamArticle(supabase, art).catch(() => false);
  const related = examLocked ? [] : ((relatedRes as any).data ?? []).map((r: any) => `${r.title} — ${SITE_URL}/article/${r.slug}`);
  const linkRule = examLocked
    ? '5. Short paragraphs and lists. LINK LOCK: this is an exam article whose internal links were placed by the editor. Keep EVERY existing <a> tag exactly as it is (same href, same anchor text, same order, same position in its sentence). Do NOT add, remove, move or reword any link.'
    : '5. Short paragraphs, lists, and 2-4 contextual internal links using ONLY the related-article URLs provided.';
  const ageDays = Math.round((Date.now() - new Date(art.updated_at ?? art.published_at).getTime()) / 864e5);
  const mainPhrase = queries[0]?.keys?.[0] ?? art.title;
  const intel = await semrushIntel(String(mainPhrase).slice(0, 120)).catch(() => null);
  // Backup when Semrush has nothing: what the top-ranking pages cover (via Firecrawl).
  const hasSemrush = !!(intel && (intel.questions.length || intel.related.length));
  const rivalAngles = hasSemrush ? [] : await firecrawlSearch(String(mainPhrase).slice(0, 120), { limit: 6 })
    .then((r) => r.filter((x) => !x.url.includes(OUR_DOMAIN)).slice(0, 5).map((x) => `${x.title} — ${x.description.slice(0, 160)}`))
    .catch(() => [] as string[]);
  const angleText = rivalAngles.length
    ? `\n\nTop-ranking pages for "${mainPhrase}" (via Firecrawl) cover these angles. Use them only to spot questions the article's OWN facts can answer; never copy wording or import their facts:\n${rivalAngles.join('\n')}`
    : '';
  const intelText = angleText || intel && (intel.questions.length || intel.related.length)
    ? angleText || `\n\nSemrush (India) — real searches around "${intel.phrase}". Answer these ONLY if the article's facts support it; never invent answers:\nQuestions people ask:\n${intel.questions.join('\n') || 'none'}\nRelated low-difficulty phrases (use naturally, no stuffing):\n${intel.related.join('\n') || 'none'}`
    : '';

  const out = parseJsonBlock(await ai(
    `You refresh existing articles on TheBulletinBriefs so they win Google clicks AND get cited by AI answer engines (Google AI Overviews/AI Mode, Gemini, ChatGPT Search, Perplexity). This is GEO (Generative Engine Optimization) layered on top of normal SEO.
${GUARDRAILS}
Use the real search queries to align headings and answer what searchers want, only with facts in the article. Never invent dates, numbers, names, links or sources.
GEO structure (apply gradually; skip any element the article's facts cannot support):
1. Quick answer: right at the top, <div class="geo-quick-answer"><p><strong>Quick answer:</strong> 40-60 words that directly answer the main query using article facts.</p></div>
2. Key facts table: if the article has 3+ concrete facts (dates, fees, eligibility, body, website, counts), add <table class="geo-facts"> with two columns (Detail | Information). No empty or guessed cells.
3. Question headings: rewrite vague <h2>s (e.g. "Overview", "Details") as natural questions people ask, each followed immediately by a 1-2 sentence direct answer before details.
4. Source attribution: when the article already names an official body, circular or website, state it clearly ("According to the official notice from ..."). Do not add sources that are not in the article.
${linkRule}
6. FAQ at the end with 3-5 questions from real queries, answered from article facts only.
Front-load the answer: the first 150-200 words, including the quick-answer box, must stand alone, directly answer the primary query, and state the most important supported facts; do not bury the answer under a generic introduction.
Define the central term or entity in a self-contained sentence on first use. Avoid vague pronouns or references that make key facts unclear when quoted on their own.
Keep the title, meta title, meta description, quick answer, facts table, body, and FAQs consistent with one another. Omit unsupported details rather than guessing, and remove filler, repeated introductions, and generic claims.
For older articles: fix outdated-looking headings ONLY when the article itself contains newer facts.
Set "needs_change" to false if the article already has this structure and edits would be cosmetic — do not propose changes for their own sake.
Return JSON: {"needs_change":true,"meta_title":"<=60 chars","meta_description":"<=155 chars","content_html":"the full improved article HTML (keep all facts)","faq":[{"q":"","a":""}],"geo":{"quick_answer":true,"facts_table":false,"question_headings":0,"faq_count":0,"source_attribution":false},"changes":["short bullet of each change"]}`,
    `Article last updated ${ageDays} days ago.\nSearch queries:\n${qList.join('\n') || 'none'}${intelText}\n\nRelated articles you may link to:\n${related.join('\n') || 'none'}\n\nCurrent title: ${art.title}\nCurrent meta title: ${art.meta_title ?? ''}\nCurrent meta description: ${art.meta_description ?? ''}\n\nArticle HTML:\n${String(art.content).slice(0, 30000)}`,
  ));

  // Hard guard: if the AI touched any internal link in an exam article, keep the original body untouched.
  if (examLocked && out?.content_html && !sameInternalLinks(String(art.content), String(out.content_html))) {
    out.content_html = String(art.content);
    out.changes = [...(Array.isArray(out.changes) ? out.changes : []), 'Article body kept as-is to protect your internal links (title/meta/FAQ only)'];
  }
  if (out && examLocked) out.exam_link_lock = true;
  const meaningful = out?.meta_title && out?.content_html && out.needs_change !== false
    && Array.isArray(out.changes) && out.changes.length > 0;
  if (!meaningful) {
    if (opts.auto) {
      await supabase.from('telegram_channel_posts').insert({
        update_id: -Date.now(), chat_id: Number(chatId), message_id: -Date.now(), text: `refresh:${art.slug}`,
        raw_update: { bot: 'bulletin', kind: 'refresh', auto: true, no_change: true }, status: 'ignored',
        ai_status: 'discarded', ai_kind: 'refresh', ai_title: art.title, draft_table: 'articles', draft_id: art.id,
      });
    } else {
      await send(chatId, out?.needs_change === false ? '👍 This article is already in good shape — no changes needed.' : '⚠️ Could not build a safe refresh for this article.');
    }
    return false;
  }

  const { data: log, error } = await supabase.from('telegram_channel_posts').insert({
    update_id: -Date.now(),
    chat_id: Number(chatId),
    message_id: sourceMessageId ?? -Date.now(),
    text: `refresh:${art.slug}`,
    raw_update: { bot: 'bulletin', kind: 'refresh', proposal: out, auto: !!opts.auto, reason: opts.reason ?? null },
    status: 'new',
    ai_status: 'drafted',
    ai_kind: 'refresh',
    ai_title: art.title,
    draft_table: 'articles',
    draft_id: art.id,
  }).select('id').single();
  if (error) throw error;

  const changes = out.changes.slice(0, 6);
  await send(chatId, [
    opts.auto ? '🤖 <b>Auto-scan found an improvement</b> — nothing is live yet' : '🔧 <b>Refresh ready</b> — nothing is live yet',
    opts.reason ? `📌 Why: ${escapeHtml(opts.reason)}` : '',
    '',
    `<b>Title:</b> ${escapeHtml(art.meta_title ?? art.title)}\n➡️ ${escapeHtml(String(out.meta_title))}`,
    `<b>Meta:</b> ${escapeHtml(art.meta_description ?? '—')}\n➡️ ${escapeHtml(String(out.meta_description ?? ''))}`,
    '',
    `<b>Changes:</b>\n${changes.map((c: string) => `• ${escapeHtml(String(c))}`).join('\n')}`,
    geoChecklist(out.geo),
    intel?.metric ? `📊 <b>Semrush:</b> "${escapeHtml(intel.phrase)}" — ${intel.metric.vol.toLocaleString('en-IN')} searches/mo · KD ${intel.metric.kd} · CPC $${intel.metric.cpc.toFixed(2)}` : '',
    rivalAngles.length ? `📡 <b>Firecrawl:</b> compared with ${rivalAngles.length} top-ranking pages (Semrush unavailable)` : '',
    intel?.questions.length ? `❓ Questions used: ${intel.questions.slice(0, 3).map((q) => escapeHtml(q)).join(' · ')}` : '',
    `🔗 ${SITE_URL}/article/${art.slug} (URL stays the same)`,
  ].filter(Boolean).join('\n'), {
    reply_markup: {
      inline_keyboard: [
        [{ text: '✅ Apply & re-index', callback_data: `ra:${log.id}` }],
        [{ text: '✏️ Title & meta only', callback_data: `rt:${log.id}` }, { text: '⏭️ Skip', callback_data: `rs:${log.id}` }],
      ],
    },
  });
  return true;
}

// ---------------- CTR booster (title + meta only) ----------------
// Pages Google already shows a lot (pos 4–12) but almost nobody clicks: the fix is the snippet, not the body.

async function lowCtr(supabase: SupabaseClient, n = 5) {
  const rows = (await pageRows(day(29), day(2)))
    .filter((r) => r.position >= 4 && r.position <= 12 && r.impressions >= 1500 && r.ctr < 0.01)
    .sort((a, b) => b.impressions - a.impressions);
  const map = await articlesBySlug(supabase, rows.map((r) => slugOf(r.keys[0])));
  return rows.filter((r) => map.has(slugOf(r.keys[0]))).slice(0, n).map((r) => ({ ...r, article: map.get(slugOf(r.keys[0])) }));
}

async function proposeCtrBoost(supabase: SupabaseClient, chatId: number | string, articleId: string, stats: { position: number; impressions: number; ctr: number }): Promise<boolean> {
  const { data: art } = await supabase.from('articles').select('id, slug, title, meta_title, meta_description, excerpt').eq('id', articleId).maybeSingle();
  if (!art) return false;
  const queries = await gsc({
    startDate: day(29), endDate: day(2), dimensions: ['query'], rowLimit: 20,
    dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'contains', expression: `/${art.slug}` }] }],
  }).catch(() => []);
  const out = parseJsonBlock(await ai(
    `You write Google search snippets for TheBulletinBriefs (Indian exam/student news). Goal: raise click-through rate for a page already ranking on page 1.
${GUARDRAILS}
- Use the exact words students search (from the queries list). Put the main search phrase first.
- Title <=60 chars, specific (numbers, posts, years like 2026), no clickbait the page does not deliver, no ALL CAPS.
- Meta description <=155 chars: say exactly what the reader gets.
Return JSON: {"meta_title":"","meta_description":"","why":"one short sentence"}`,
    `Search queries (query, position, impressions, clicks):\n${queries.map((q) => `${q.keys[0]} | ${q.position.toFixed(1)} | ${q.impressions} | ${q.clicks}`).join('\n') || 'none'}\n\nCurrent title: ${art.meta_title || art.title}\nCurrent meta: ${art.meta_description ?? ''}\nPage summary: ${art.excerpt ?? ''}`,
  ));
  if (!out?.meta_title) return false;
  const proposal = { meta_title: String(out.meta_title).slice(0, 60), meta_description: String(out.meta_description ?? '').slice(0, 155) };
  const { data: log, error } = await supabase.from('telegram_channel_posts').insert({
    update_id: -Date.now(), chat_id: Number(chatId), message_id: -Date.now(), text: `ctr:${art.slug}`,
    raw_update: { bot: 'bulletin', kind: 'refresh', ctr: true, auto: true, proposal, reason: 'low CTR' },
    status: 'new', ai_status: 'drafted', ai_kind: 'refresh', ai_title: art.title, draft_table: 'articles', draft_id: art.id,
  }).select('id').single();
  if (error) throw error;
  await send(chatId, [
    '🎯 <b>High-CTR boost</b> — nothing is live yet',
    `<b>${escapeHtml(art.title)}</b>`,
    `pos ${stats.position.toFixed(1)} · ${stats.impressions.toLocaleString('en-IN')} impressions · CTR ${(stats.ctr * 100).toFixed(1)}%`,
    '',
    `<b>Title:</b> ${escapeHtml(art.meta_title || art.title)}\n➡️ ${escapeHtml(proposal.meta_title)}`,
    `<b>Meta:</b> ${escapeHtml(art.meta_description ?? '—')}\n➡️ ${escapeHtml(proposal.meta_description)}`,
    out.why ? `💡 ${escapeHtml(String(out.why))}` : '',
    `🔗 ${SITE_URL}/article/${art.slug} (URL stays the same)`,
  ].filter(Boolean).join('\n'), {
    reply_markup: { inline_keyboard: [[
      { text: '⚡ Apply title & meta', callback_data: `rt:${log.id}` },
      { text: '🔄 Try another', callback_data: `ctr:${art.id}` },
      { text: '⏭️ Skip', callback_data: `rs:${log.id}` },
    ]] },
  });
  return true;
}

async function cmdCtr(supabase: SupabaseClient, chatId: number | string) {
  const list = await lowCtr(supabase, 5);
  if (!list.length) return send(chatId, '🎯 No page-1 articles with very low CTR right now. 👍');
  await send(chatId, `🎯 Found ${list.length} page-1 articles that get seen but not clicked. Preparing new titles…`);
  for (const r of list) await proposeCtrBoost(supabase, chatId, r.article.id, r).catch((e) => console.error('ctr boost failed', e));
}

// ---------------- All-day scan (old-article booster) ----------------

const COOLDOWN_DAYS = 14;
const MAX_AUTO_PER_DAY = 6;
const PER_RUN = 1;

async function staleBoost(supabase: SupabaseClient, n = 10) {
  const rows = (await pageRows(day(29), day(2)))
    .filter((r) => r.impressions >= 20 && r.position > 5 && r.position <= 30);
  const map = await articlesBySlug(supabase, rows.map((r) => slugOf(r.keys[0])));
  const cutoff = Date.now() - 90 * 864e5;
  return rows
    .map((r) => ({ ...r, article: map.get(slugOf(r.keys[0])) }))
    .filter((r) => r.article && new Date(r.article.updated_at ?? r.article.published_at).getTime() < cutoff)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, n);
}

export async function scanCycle(): Promise<Record<string, unknown>> {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ids = await admins();
  if (!ids.length) return { ok: false, reason: 'no admins configured' };

  const today = new Date().toISOString().slice(0, 10);
  const { count } = await supabase.from('telegram_channel_posts').select('id', { count: 'exact', head: true })
    .eq('ai_kind', 'refresh').eq('raw_update->>auto', 'true').is('raw_update->>no_change', null)
    .gte('created_at', `${today}T00:00:00Z`);
  if ((count ?? 0) >= MAX_AUTO_PER_DAY) return { ok: true, skipped: 'daily cap reached' };

  // 1) CTR booster first: biggest, safest win (title + meta only). One per run, 14-day cooldown per page.
  const ctrSince = new Date(Date.now() - COOLDOWN_DAYS * 864e5).toISOString();
  const low = await lowCtr(supabase, 10).catch(() => []);
  if (low.length) {
    const { data: recentCtr } = await supabase.from('telegram_channel_posts').select('draft_id')
      .eq('ai_kind', 'refresh').in('draft_id', low.map((r) => r.article.id)).gte('created_at', ctrSince);
    const coolCtr = new Set((recentCtr ?? []).map((r: any) => r.draft_id));
    const pick = low.find((r) => !coolCtr.has(r.article.id));
    if (pick && await proposeCtrBoost(supabase, ids[0], pick.article.id, pick).catch(() => false)) {
      return { ok: true, proposed: 1, kind: 'ctr' };
    }
  }

  const [strike, dec, old] = await Promise.all([striking(supabase, 10), decay(supabase, 10), staleBoost(supabase, 10)]);
  type Cand = { id: string; slug: string; reason: string; imp: number; pos: number };
  const candidates: Cand[] = [
    ...dec.map((d) => ({ id: d.article.id, slug: d.article.slug, imp: d.before * 20, pos: d.pos ?? 15, reason: `losing clicks (${d.before} → ${d.after} in 28 days)` })),
    ...old.map((o) => ({ id: o.article.id, slug: o.article.slug, imp: o.impressions, pos: o.position, reason: `old article still ranking at ${o.position.toFixed(1)} with ${o.impressions} impressions — boost candidate` })),
    ...strike.map((s) => ({ id: s.article.id, slug: s.article.slug, imp: s.impressions, pos: s.position, reason: `striking distance: position ${s.position.toFixed(1)}, ${s.impressions} impressions` })),
  ];
  const seen = new Set<string>();
  const unique = candidates.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));

  // Revenue-weighted order: impressions × (1 + 10·CPC) × position weight (page-2 tops score highest).
  const topQ = await topQueryPerPage();
  const metrics = await semrushMetrics(unique.map((c) => topQ.get(c.slug) ?? '')).catch(() => new Map());
  const score = (c: Cand) => {
    const m = metrics.get((topQ.get(c.slug) ?? '').toLowerCase());
    const posW = c.pos <= 3 ? 0.3 : c.pos <= 20 ? 1 : 0.5;
    return c.imp * (1 + 10 * (m?.cpc ?? 0)) * posW;
  };
  for (const c of unique) {
    const m = metrics.get((topQ.get(c.slug) ?? '').toLowerCase());
    if (m?.cpc) c.reason += ` · CPC $${m.cpc.toFixed(2)}`;
  }
  unique.sort((a, b) => score(b) - score(a));
  if (!unique.length) return { ok: true, proposed: 0 };

  const since = new Date(Date.now() - COOLDOWN_DAYS * 864e5).toISOString();
  const { data: recent } = await supabase.from('telegram_channel_posts').select('draft_id')
    .eq('ai_kind', 'refresh').in('draft_id', unique.map((c) => c.id)).gte('created_at', since);
  const cooled = new Set((recent ?? []).map((r: any) => r.draft_id));
  const queue = unique.filter((c) => !cooled.has(c.id));

  let proposed = 0, checked = 0;
  for (const c of queue) {
    if (proposed >= PER_RUN || checked >= 3) break;
    checked++;
    if (await proposeRefresh(supabase, ids[0], c.id, null, { auto: true, reason: c.reason })) proposed++;
  }
  return { ok: true, proposed, checked, remaining: queue.length - checked };
}

// ---------------- Supervised article intake ----------------

const ArticleDraftSchema = z.object({
  title: z.string(),
  excerpt: z.string(),
  meta_title: z.string(),
  meta_description: z.string(),
  category_slug: z.string(),
  article_type: z.enum(['exam_brief', 'general_news']),
  summary: z.string(),
  content_markdown: z.string(),
  safety_notes: z.string(),
});

type ArticleDraft = z.infer<typeof ArticleDraftSchema>;

function renderSafeMarkdown(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const html: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  const closeList = () => {
    if (list) html.push(`</${list}>`);
    list = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) { closeList(); continue; }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      closeList();
      html.push(`<h2>${escapeHtml(heading[1])}</h2>`);
      continue;
    }
    const bullet = line.match(/^[-*]\s+(.+)$/);
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (bullet || numbered) {
      const nextList = bullet ? 'ul' : 'ol';
      if (list !== nextList) { closeList(); html.push(`<${nextList}>`); list = nextList; }
      html.push(`<li>${escapeHtml((bullet ?? numbered)?.[1] ?? '')}</li>`);
      continue;
    }
    closeList();
    html.push(`<p>${escapeHtml(line)}</p>`);
  }
  closeList();
  return html.join('\n');
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function createArticleDraft(supabase: SupabaseClient, update: any, msg: any, input: string) {
  const chatId = msg.chat.id as number;
  if (input.length < 80) {
    await send(chatId, 'Please send the article text, official notice details, or a forwarded post with enough context. A link by itself is not opened or treated as verified evidence.');
    return;
  }
  if (input.length > 20000) {
    await send(chatId, 'This message is too long to review safely. Please split it into shorter source posts.');
    return;
  }

  const { data: allCategories, error: categoryError } = await supabase
    .from('categories').select('id, name, slug, parent_id').order('name');
  if (categoryError || !allCategories?.length) throw new Error('Could not load the site categories. No draft was created.');

  const excludedRoots = new Set(allCategories.filter((c: any) => ['upscbriefs', 'web3forindia'].includes(c.slug)).map((c: any) => c.id));
  const categories = allCategories.filter((c: any) =>
    !['upscbriefs', 'web3forindia'].includes(c.slug) && !excludedRoots.has(c.parent_id),
  );
  const categoryBySlug = new Map(categories.map((c: any) => [c.slug, c]));
  const categoryById = new Map(allCategories.map((c: any) => [c.id, c]));
  const categoryChoices = categories.map((c: any) => {
    const parent = c.parent_id ? categoryById.get(c.parent_id) : null;
    return `${c.slug} — ${parent ? `${parent.name} > ` : ''}${c.name}`;
  }).join('\n');

  const { data: log, error: logError } = await supabase.from('telegram_channel_posts').insert({
    update_id: update.update_id,
    chat_id: Number(chatId),
    message_id: Number(msg.message_id),
    text: input,
    media_type: msg.photo?.length ? 'photo' : msg.document ? 'document' : msg.video ? 'video' : null,
    media_file_id: msg.photo?.length ? msg.photo[msg.photo.length - 1]?.file_id ?? null : msg.document?.file_id ?? msg.video?.file_id ?? null,
    posted_at: msg.date ? new Date(msg.date * 1000).toISOString() : null,
    raw_update: update,
    status: 'converting',
    ai_status: 'pending',
    ai_kind: 'article_draft',
  }).select('id').single();

  if (logError || !log) {
    if (logError?.code === '23505') {
      await send(chatId, 'This Telegram post was already received. Check the earlier draft card before sending it again.');
      return;
    }
    throw new Error(`Could not save this post for review: ${logError?.message ?? 'unknown error'}`);
  }

  const hasSourceLink = /https?:\/\/\S+/i.test(input);
  const gateway = createLovableAiGatewayProvider(await aiKey());
  const result = streamText({
    model: gateway(AI_MODEL),
    output: Output.object({ schema: ArticleDraftSchema }),
    system: `You are the supervised editorial assistant for TheBulletinBriefs, an Indian news and government-exam information site. Create a clear, useful article draft from ONLY the material supplied. Never add, infer, or update names, dates, eligibility rules, vacancies, statistics, quotes, sources, or links. Do not claim a notice is official or facts are independently verified. If the source is ambiguous, say so plainly in safety_notes and keep the article narrowly factual. Do not pad thin material. Return a category_slug exactly from the allowed list. Use article_type exam_brief for exam notices/results/admit cards/application updates and general_news otherwise. Use a concise title (under 60 characters where practical), factual excerpt, meta title (maximum 60 characters), meta description (maximum 155 characters), a 1–2 sentence summary, and clean Markdown with useful headings. In content_markdown, do not include HTML, fabricated citations, a made-up publication date, or claims absent from the input. Keep the wording original and helpful; no keyword stuffing or sensationalism. If there is not enough source material for a responsible article, explain the specific missing details in safety_notes and keep the draft minimal rather than guessing.\n\nAllowed categories (exact slug and site path):\n${categoryChoices}`,
    prompt: `Prepare a private article draft from this administrator-supplied source. The source link, if any, has not been opened or independently verified.\n\n${input}`,
  });

  let draft: ArticleDraft;
  try {
    draft = await result.output;
  } catch (error) {
    await supabase.from('telegram_channel_posts').update({
      ai_status: 'failed', status: 'new', ai_error: String((error as Error)?.message ?? error).slice(0, 1000),
    }).eq('id', log.id);
    throw error;
  }

  const category = categoryBySlug.get(draft.category_slug.trim());
  if (!category) {
    await supabase.from('telegram_channel_posts').update({
      ai_status: 'failed', status: 'new', ai_error: 'AI selected a category outside the allowed list.',
    }).eq('id', log.id);
    throw new Error('The draft selected an unavailable category. No article was created; please resend the source.');
  }

  const content = renderSafeMarkdown(draft.content_markdown.trim());
  const plainContent = stripHtml(content);
  if (plainContent.length < 160) {
    await supabase.from('telegram_channel_posts').update({
      ai_status: 'failed', status: 'new', ai_error: 'Source did not support a useful article draft.',
    }).eq('id', log.id);
    throw new Error('There is not enough source detail to create a useful article without guessing. Please send the full notice or article text.');
  }

  const baseSlug = slugify(draft.title) || `brief-${update.update_id}`;
  let proposedSlug = baseSlug;
  for (let suffix = 2; suffix < 20; suffix++) {
    const { data: taken } = await supabase.from('articles').select('id').eq('slug', proposedSlug).maybeSingle();
    if (!taken) break;
    proposedSlug = `${baseSlug.slice(0, 80)}-${suffix}`;
  }

  const wordCount = plainContent.split(/\s+/).filter(Boolean).length;
  const { data: article, error: articleError } = await supabase.from('articles').insert({
    title: draft.title.trim().slice(0, 180),
    slug: proposedSlug,
    content,
    excerpt: draft.excerpt.trim().slice(0, 500),
    summary: draft.summary.trim().slice(0, 1000),
    author: 'The Bulletin Briefs Desk',
    category_id: category.id,
    meta_title: (draft.meta_title.trim() || draft.title.trim()).slice(0, 60),
    meta_description: draft.meta_description.trim().slice(0, 155),
    published: false,
    status: 'draft',
    published_at: null,
    reading_time: Math.max(1, Math.ceil(wordCount / 200)),
    language: 'en',
  }).select('id').single();

  if (articleError || !article) {
    await supabase.from('telegram_channel_posts').update({
      ai_status: 'failed', status: 'new', ai_error: articleError?.message ?? 'Article insert failed.',
    }).eq('id', log.id);
    throw new Error(`Could not save the private article draft: ${articleError?.message ?? 'unknown error'}`);
  }

  await supabase.from('telegram_channel_posts').update({
    ai_status: 'drafted',
    status: 'converted',
    ai_title: draft.title.trim(),
    ai_summary: draft.summary.trim(),
    draft_table: 'articles',
    draft_id: article.id,
    article_id: article.id,
    ai_metadata: {
      category_slug: category.slug,
      article_type: draft.article_type,
      safety_notes: draft.safety_notes.trim().slice(0, 1000),
      source_link_in_message: hasSourceLink,
      word_count: wordCount,
    },
  }).eq('id', log.id);

  const categoryPath = category.parent_id ? categoryById.get(category.parent_id)?.name : null;
  await send(chatId, [
    '📝 <b>Private article draft ready</b> — nothing is live yet',
    '',
    `<b>${escapeHtml(draft.title.trim())}</b>`,
    `📂 ${escapeHtml(categoryPath ? `${categoryPath} › ${category.name}` : category.name)} · ${draft.article_type === 'exam_brief' ? 'Exam brief' : 'News'}`,
    `🔎 ${escapeHtml(draft.summary.trim().slice(0, 500))}`,
    `📄 ${wordCount} words · proposed URL: <code>/article/${escapeHtml(proposedSlug)}</code>`,
    hasSourceLink ? '🔗 A link was included but not independently verified.' : '⚠️ No source link was included; verify dates and claims before publishing.',
    draft.safety_notes.trim() ? `🛡️ ${escapeHtml(draft.safety_notes.trim().slice(0, 500))}` : '',
  ].filter(Boolean).join('\n'), {
    reply_markup: {
      inline_keyboard: [
        [{ text: '👁 Preview', callback_data: `bdpreview:${log.id}` }, { text: '✅ Publish', callback_data: `bdpub:${log.id}` }],
        [{ text: '🗑 Discard', callback_data: `bddel:${log.id}` }],
      ],
    },
  });
}

async function handleButton(supabase: SupabaseClient, cq: any) {
  const [action, id] = String(cq.data ?? '').split(':');
  const answer = (text: string, alert = false) => tg('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: alert });
  if (!(await admins()).includes(String(cq.from?.id))) return answer('You are not allowed to do this.', true);
  const chatId = cq.message?.chat?.id;

  if (action === 'rf') {
    await answer('Building refresh…');
    return proposeRefresh(supabase, chatId, id, cq.message?.message_id ?? null);
  }
  if (action === 'ctr') {
    await answer('Writing another title…');
    const row = (await lowCtr(supabase, 20)).find((r) => r.article.id === id);
    return proposeCtrBoost(supabase, chatId, id, row ?? { position: 0, impressions: 0, ctr: 0 });
  }

  const { data: log } = await supabase.from('telegram_channel_posts')
    .select('id, draft_id, ai_title, ai_status, raw_update').eq('id', id).maybeSingle();
  if (!log?.draft_id) return answer('This proposal no longer exists.');
  if (log.ai_status !== 'drafted') return answer('Already handled.');
  const p = log.raw_update?.proposal ?? {};

  if (action === 'bdpreview') {
    const { data: article } = await supabase.from('articles').select('title, content, meta_description').eq('id', log.draft_id).maybeSingle();
    if (!article) return answer('Draft not found.');
    const preview = stripHtml(String(article.content ?? '')).slice(0, 2600);
    await send(chatId, `<b>Draft preview — ${escapeHtml(String(article.title))}</b>\n\n${escapeHtml(preview)}${preview.length >= 2600 ? '…' : ''}\n\n<i>Still private. Use the original card to publish or discard.</i>`);
    return answer('Preview sent in this chat.');
  }

  if (action === 'bddel') {
    const { error } = await supabase.from('articles').delete().eq('id', log.draft_id).eq('published', false);
    if (error) return answer('Could not discard the draft.', true);
    await supabase.from('telegram_channel_posts').update({ ai_status: 'discarded', status: 'ignored', draft_id: null, article_id: null }).eq('id', id);
    if (cq.message?.message_id) await tg('editMessageText', { chat_id: chatId, message_id: cq.message.message_id, text: `🗑 <b>Discarded</b>\n\n${escapeHtml(log.ai_title ?? 'Draft')} was removed and never went public.`, parse_mode: 'HTML' });
    return answer('Draft discarded.');
  }

  if (action === 'bdpub') {
    const { data: publishedRows, error } = await supabase.from('articles').update({
      published: true,
      status: 'published',
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', log.draft_id).eq('published', false).select('id, slug');
    if (error || !publishedRows?.length) return answer('Publishing failed or this draft was already handled.', true);
    await supabase.from('telegram_channel_posts').update({ ai_status: 'published', status: 'converted', article_id: log.draft_id }).eq('id', id);
    const { error: indexError } = await supabase.functions.invoke('google-index-now', {
      body: { articleId: log.draft_id, pageType: 'article', action: 'publish' },
    });
    if (indexError) console.error('bulletin publish indexing request failed:', indexError.message);
    const url = `${SITE_URL}/article/${publishedRows[0].slug}`;
    if (cq.message?.message_id) await tg('editMessageText', {
      chat_id: chatId,
      message_id: cq.message.message_id,
      text: `✅ <b>Published</b>\n\n${escapeHtml(log.ai_title ?? 'Article')}\n🔗 ${escapeHtml(url)}\n${indexError ? '⚠️ Google re-crawl request failed; the page remains published.' : '📡 Sent for Google re-crawl.'}`,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    return answer('Published.');
  }

  let text: string;
  if (action === 'rs') {
    await supabase.from('telegram_channel_posts').update({ ai_status: 'discarded', status: 'ignored' }).eq('id', id);
    text = `⏭️ <b>Skipped</b> — ${escapeHtml(log.ai_title ?? '')} left unchanged.`;
    await answer('Skipped');
  } else {
    const patch: Record<string, unknown> = {
      meta_title: String(p.meta_title).slice(0, 60),
      meta_description: p.meta_description ? String(p.meta_description).slice(0, 160) : undefined,
      updated_at: new Date().toISOString(),
    };
    if (action === 'ra') {
      const { data: cur } = await supabase.from('articles').select('id, category_id, content').eq('id', log.draft_id).maybeSingle();
      const locked = p.exam_link_lock || (cur && await isExamArticle(supabase, cur).catch(() => false));
      if (!locked || !cur || sameInternalLinks(String(cur.content), String(p.content_html))) {
        patch.content = String(p.content_html);
      }
      if (Array.isArray(p.faq) && p.faq.length) {
        patch.faq_schema = {
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: p.faq.slice(0, 8).map((f: any) => ({ '@type': 'Question', name: String(f.q), acceptedAnswer: { '@type': 'Answer', text: String(f.a) } })),
        };
      }
    }
    const { error } = await supabase.from('articles').update(patch).eq('id', log.draft_id);
    if (error) { console.error(error); return answer('Update failed.', true); }
    await supabase.from('telegram_channel_posts').update({ ai_status: 'published', status: 'converted', article_id: log.draft_id }).eq('id', id);
    const { error: ie } = await supabase.functions.invoke('google-index-now', {
      body: { articleId: log.draft_id, pageType: 'article', action: 'update' },
    });
    if (ie) console.error('re-index failed:', ie.message);
    text = `✅ <b>${action === 'ra' ? 'Refresh applied' : 'Title & meta updated'}</b>\n${escapeHtml(log.ai_title ?? '')}\n${ie ? '⚠️ Re-index request failed — it will be picked up by the sitemap.' : '📡 Sent to Google for re-crawl.'}`;
    await answer('Done ✅');
  }
  if (cq.message?.message_id) {
    await tg('editMessageText', { chat_id: chatId, message_id: cq.message.message_id, text, parse_mode: 'HTML', disable_web_page_preview: true });
  }
}

// ---------------- Daily pulse (8:00 AM IST) ----------------

export async function dailyPulse(): Promise<Record<string, unknown>> {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const today = new Date().toISOString().slice(0, 10);
  const { data: done } = await supabase.from('telegram_channel_posts').select('id')
    .eq('ai_kind', 'pulse').eq('text', `pulse:${today}`).limit(1);
  if (done?.length) return { ok: true, skipped: 'already sent today' };

  const ids = await admins();
  if (!ids.length) return { ok: false, reason: 'no admins configured' };

  const [y, base, strike, dec] = await Promise.all([
    gsc({ startDate: day(2), endDate: day(2), dimensions: ['date'] }),
    gsc({ startDate: day(9), endDate: day(3), dimensions: ['date'] }),
    striking(supabase, 1),
    decay(supabase, 1),
  ]);
  const a = totals(y), b = totals(base);
  const avgClicks = b.clicks / 7, avgImp = b.imp / 7;
  const text = [
    `☀️ <b>Morning SEO pulse</b> — ${day(2)}`,
    `Clicks <b>${a.clicks}</b> (${pct(a.clicks, avgClicks)} vs 7-day avg)`,
    `Impressions <b>${a.imp}</b> (${pct(a.imp, avgImp)})`,
    `CTR ${(a.ctr * 100).toFixed(2)}% · Avg pos ${a.pos.toFixed(1)}`,
    strike[0] ? `\n🎯 <b>Today's pick:</b> ${escapeHtml(strike[0].article.title)} (pos ${strike[0].position.toFixed(1)})` : '',
    dec[0] ? `📉 <b>Watch:</b> ${escapeHtml(dec[0].article.title)} (${dec[0].before} → ${dec[0].after} clicks)` : '',
  ].filter(Boolean).join('\n');
  const buttons = [
    ...(strike[0] ? [{ text: '🔧 Refresh pick', callback_data: `rf:${strike[0].article.id}` }] : []),
    ...(dec[0] ? [{ text: '🔧 Fix decaying', callback_data: `rf:${dec[0].article.id}` }] : []),
  ];
  for (const id of ids) await send(id, text, buttons.length ? { reply_markup: { inline_keyboard: [buttons] } } : {});
  await supabase.from('telegram_channel_posts').insert({
    update_id: -Date.now(), chat_id: Number(ids[0]), message_id: -Date.now(), text: `pulse:${today}`,
    raw_update: { bot: 'bulletin', kind: 'pulse' }, status: 'ignored', ai_status: 'published', ai_kind: 'pulse',
  });
  return { ok: true, sent: ids.length };
}

// ---------------- Entry ----------------

/** Exam engine hands already-covered topics to the existing approved refresh flow. */
const examRefresh = (supabase: SupabaseClient) => (chatId: number | string, slug: string) =>
  proposeRefresh(supabase, chatId, slug, null, { reason: 'Exam plan: topic already covered — refresh instead of a new page' });

/** Shared bot plumbing handed to the exam-cycle rollover engine. */
const cycleDeps: CycleDeps = {
  send, tg, ai, admins,
  pageRows: () => pageRows(day(29), day(2), 1000),
  pageQueries: async (slug) => (await gsc({
    startDate: day(29), endDate: day(2), dimensions: ['query'], rowLimit: 20,
    dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'contains', expression: `/${slug}` }] }],
  })).map((q) => `${q.keys[0]} | ${q.position.toFixed(1)} | ${q.impressions} | ${q.clicks}`),
};

export async function handleBulletin(req: Request): Promise<Response> {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const secret = await deriveSecret(await bulletinToken());
  const update = await req.json().catch(() => null);

  if (!safeEqual(req.headers.get('X-Telegram-Bot-Api-Secret-Token'), secret)) {
    // Scheduled trigger: requires the Vault token, idempotent (once per day), only messages the admins.
    if (update?.action === 'pulse' || update?.action === 'scan' || update?.action === 'cluster_pulse' || update?.action === 'exam_pulse' || update?.action === 'explainer_pulse' || update?.action === 'story_pulse' || update?.action === 'web3_weekend' || update?.action === 'event_pulse' || update?.action === 'cycle_pulse') {
      const { data: valid } = await supabase.rpc('verify_article_maintenance_trigger', { candidate: String(update.trigger_token ?? '') });
      if (valid !== true) return new Response('Unauthorized', { status: 401 });
      // Run in the background so the scheduler's 5s HTTP timeout never cuts the scan off.
      const job = (update.action === 'cycle_pulse' ? cyclePulse(supabase, cycleDeps) : update.action === 'scan' ? scanCycle() : update.action === 'cluster_pulse' ? clusterPulse(supabase, send) : update.action === 'explainer_pulse' ? explainerPulse(supabase, send) : update.action === 'story_pulse' ? storyPulse(supabase, send) : update.action === 'exam_pulse' ? examPulse(supabase, send, examRefresh(supabase)) : update.action === 'web3_weekend' ? web3WeekendPulse(supabase, send) : update.action === 'event_pulse' ? (async () => runEventPulse(supabase, send, await adminTelegramIds()))() : dailyPulse())
        .catch((e) => console.error(`bulletin ${update.action} failed`, e));
      // @ts-ignore EdgeRuntime is available in Supabase Edge Functions
      if (typeof EdgeRuntime !== 'undefined') { EdgeRuntime.waitUntil(job); return ok({ ok: true, queued: update.action }); }
      return ok(await job);
    }
    return new Response('Unauthorized', { status: 401 });
  }
  if (!update) return ok({ ok: true, ignored: true });

  const background = (chatId: number, p: Promise<unknown>) => {
    const run = p.catch(async (e) => {
      console.error('bulletin task failed:', e);
      await send(chatId, `⚠️ ${escapeHtml(String((e as Error)?.message ?? e).slice(0, 300))}`);
    });
    // @ts-ignore EdgeRuntime is available in Supabase Edge Functions
    if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(run);
  };

  if (update.callback_query) {
    const cq = update.callback_query;
    const isHackathon = /^hk(pub|rej):/.test(String(cq.data ?? ''));
    const isCluster = /^cl(pub|del|re):/.test(String(cq.data ?? ''));
    const isWeb3 = /^w3(apply|skip)$/.test(String(cq.data ?? ''));
    const isExam = /^ex(pub|push|del|re):/.test(String(cq.data ?? ''));
    if (isEventBulkCallback(cq.data)) {
      const review = admins().then((ids) => handleEventBulkCallback(supabase, cq, tg, ids));
      if (typeof cq.message?.chat?.id === 'number') background(cq.message.chat.id, review);
      else void review.catch((e) => console.error('event bulk callback failed:', e));
      return ok();
    }
    if (isEventReviewCallback(cq.data)) {
      const review = admins().then((ids) => handleEventReviewCallback(supabase, cq, tg, ids));
      if (typeof cq.message?.chat?.id === 'number') background(cq.message.chat.id, review);
      else void review.catch((e) => console.error('event review callback failed:', e));
      return ok();
    }
    if (isCycleCallback(cq.data)) {
      background(cq.message?.chat?.id, handleCycleButton(supabase, cycleDeps, cq));
      return ok();
    }
    if (isHackathon) {
      const review = handleHackathonReviewCallback(supabase, cq);
      if (typeof cq.message?.chat?.id === 'number') background(cq.message.chat.id, review);
      else void review.catch((e) => console.error('hackathon review callback failed:', e));
      return ok();
    }
    background(cq.message?.chat?.id, isStoryCallback(cq.data) ? handleStoryButton(supabase, cq, send, tg) : isExplainerCallback(cq.data) ? handleExplainerButton(supabase, cq, send, tg) : isExam ? handleExamButton(supabase, cq, send, tg, examRefresh(supabase)) : isWeb3 ? handleWeb3Button(supabase, cq, send, tg) : isCluster ? handleClusterButton(supabase, cq, send, tg) : handleButton(supabase, cq));
    return ok();
  }

  const msg = update.message;
  if (!msg?.chat?.id || !msg.from?.id) return ok({ ok: true, ignored: true });
  const text: string = String(msg.text ?? msg.caption ?? '').trim();
  const chatId = msg.chat.id;

  if (!(await admins()).includes(String(msg.from.id))) {
    await send(chatId, `🔒 This bot is private.\nYour Telegram ID is <code>${msg.from.id}</code> — share it with the site owner to get access.`);
    return ok();
  }

  try {
    await ensureCommandMenu();
  } catch (e) {
    console.error('Could not register Telegram command menu:', e);
  }

  if (isEventJsonDocument(msg.document)) {
    background(chatId, handleEventFile(supabase, chatId, msg.document, isHackathonUploadRequest(msg.caption, msg.reply_to_message?.text)));
    return ok();
  }
  if (msg.reply_to_message?.text === EVENT_UPLOAD_PROMPT) {
    await send(chatId, 'Please attach your events .json file, then send /approve_all when the upload finishes.');
    return ok();
  }
  if ((msg.photo?.length || msg.document) && msg.reply_to_message && await handleExamPhoto(supabase, msg, send, tg)) return ok();
  if ((msg.photo?.length || msg.document) && msg.reply_to_message && await handleExplainerPhoto(supabase, msg, send, tg)) return ok();

  const [cmd, ...rest] = text.split(/\s+/);
  const arg = rest.join(' ');
  const normalizedCommand = cmd.toLowerCase().replace(/@\w+$/, '');
  if (normalizedCommand === '/cycle_status' || normalizedCommand === '/cycle_next' || cycleCommandYear(normalizedCommand) !== undefined) {
    background(chatId, handleCycleCommand(supabase, cycleDeps, chatId, normalizedCommand, arg));
  } else if (normalizedCommand === '/hackathon') {
    background(chatId, handleHackathonCommand(supabase, chatId, arg));
  } else if (normalizedCommand === '/event_pulse') {
    await send(chatId, '🔎 Fetching new tech conferences… a review card follows in a minute or two.');
    background(chatId, runEventPulse(supabase, send, [String(chatId)]));
  } else if (normalizedCommand === '/events_review' || (normalizedCommand === '/events' && arg.trim().toLowerCase() === 'review')) {
    background(chatId, handleEventsReview(supabase, chatId));
  } else if (normalizedCommand === '/approve_all' || normalizedCommand === '/events_approve_all' || normalizedCommand === '/events_reject_all' || /^approve\s+all$/i.test(text)) {
    background(chatId, handleEventsBulk(supabase, chatId, normalizedCommand === '/events_reject_all' ? 'rej' : 'pub', /^approve\s+all$/i.test(text) ? '' : arg));
  } else if (shouldPromptForEventUpload(normalizedCommand, arg)) {
    await send(chatId, EVENT_UPLOAD_PROMPT, { reply_markup: { force_reply: true, selective: true } });
  } else if (normalizedCommand === '/event' || normalizedCommand === '/events') {
    background(chatId, handleEventCommand(supabase, chatId, text.slice(cmd.length)));
  } else switch (normalizedCommand) {
    case '/status': case '/performance': background(chatId, cmdStatus(chatId)); break;
    case '/striking': background(chatId, cmdStriking(supabase, chatId)); break;
    case '/ctr': background(chatId, cmdCtr(supabase, chatId)); break;
    case '/decay': background(chatId, cmdDecay(supabase, chatId)); break;
    case '/audit': background(chatId, cmdAudit(supabase, chatId)); break;
    case '/grow': background(chatId, cmdGrow(supabase, chatId)); break;
    case '/gaps': background(chatId, cmdGaps(supabase, chatId, arg.trim())); break;
    case '/pulse': background(chatId, dailyPulse()); break;
    case '/scan': background(chatId, scanCycle().then(async (r: any) => {
      if (!r.proposed) await send(chatId, r.skipped ? `ℹ️ ${r.skipped}` : '✅ Scan done — no article needs changes right now.');
    })); break;
    case '/web3': background(chatId, handleWeb3Command(supabase, chatId, arg, send)); break;
    case '/cluster': background(chatId, handleClusterCommand(supabase, chatId, arg, send)); break;
    case '/exam': background(chatId, handleExamCommand(supabase, chatId, arg, send, tg, examRefresh(supabase))); break;
    case '/explainer': background(chatId, handleExplainerCommand(supabase, chatId, arg, send, tg)); break;
    case '/story': background(chatId, Promise.resolve(handleStoryCommand(supabase, chatId, arg, send))); break;
    case '/help': case '/start': await send(chatId, HELP); break;
    case '/refresh':
      if (!arg) await send(chatId, 'Usage: /refresh &lt;article slug or link&gt;');
      else background(chatId, proposeRefresh(supabase, chatId, arg, msg.message_id ?? null));
      break;
    default:
      if (text.startsWith('{') || text.startsWith('[')) {
        background(chatId, handleHackathonCommand(supabase, chatId, text));
      } else if (text.includes('thebulletinbriefs.in/') && text.length < 260) {
        const match = text.match(/\S*thebulletinbriefs\.in\/\S+/);
        if (match) background(chatId, proposeRefresh(supabase, chatId, match[0], msg.message_id ?? null));
        else await send(chatId, HELP);
      } else if (text) {
        await send(chatId, '📥 Source received. I’m preparing a private draft for your review…');
        background(chatId, createArticleDraft(supabase, update, msg, text));
      } else if (msg.photo?.length || msg.document || msg.video) {
        await send(chatId, 'I received the attachment, but I can’t safely extract its contents yet. Please add the source text or a caption with the key details.');
      } else {
        await send(chatId, HELP);
      }
  }
  return ok();
}
