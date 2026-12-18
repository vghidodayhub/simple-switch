/**
 * "How it works" Explainer Engine for @thebulletinbriefsbot (/explainer).
 *
 * Plan: explainer_cluster_queries (32 blueprints in 4 pillars, see explainer_plan.json). Rules:
 *  - one draft per blueprint, saved private in the blueprint's own section and under its author
 *  - structure: direct-answer box, mechanics with a diagram, exam/industry takeaway, glossary, FAQ
 *  - internal links only to the blueprint's cross-section pages and its related live articles;
 *    every other internal link is removed before saving, dead source links lose their link
 *  - figures come only from the named official sources; nothing is invented
 *  - nothing goes live without a landscape featured image >=1200px wide and a clean quality gate
 */
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { streamText } from 'npm:ai';
import { createLovableAiGatewayProvider } from '../_shared/ai-gateway.ts';
import { escapeHtml } from '../_shared/tg.ts';
import { adminTelegramIds, aiKey, bulletinToken } from '../_shared/connector_keys.ts';
import { discoverIssue, imageSize } from './image_size.ts';
import PLAN from './explainer_plan.json' with { type: 'json' };
import {
  EXPLAINER_MIN_WORDS, explainerIssues, explainerSlug, externalLinks, internalLinkPaths, keepAllowedLinks,
  matchesPillar, parseExplainerDraft, unwrapLinks, type Bridge,
} from './explainer_rules.ts';
import { explainerPulseSkip } from './explainer_pacing.ts';
import { proposeStory } from './web_story_agent.ts';

const SITE_URL = 'https://www.thebulletinbriefs.in';
const AI_MODEL = 'google/gemini-3.8-flash';
const DESK = 'TheBulletinBriefs Explainer Desk';
const TABLE = 'explainer_cluster_queries';

type Send = (chatId: number | string, text: string, extra?: Record<string, unknown>) => Promise<any>;
type Tg = (method: string, body: Record<string, unknown>) => Promise<any>;

export const EXPLAINER_HELP = [
  '⚙️ <b>How-It-Works Explainers</b>',
  '/explainer — progress in each of the 4 pillars',
  '/explainer plan sports — the topics of one pillar (sports, defence, fintech, career)',
  '/explainer next — draft the most important topic not written yet',
  '/explainer draft EXP-SPT-01 — draft one topic',
  '/explainer image EXP-SPT-01 &lt;image link&gt; — attach the featured image',
  'Or reply to a draft card with a photo (landscape, min 1200px wide).',
  '/explainer import — load/refresh the topic plan',
].join('\n');

export const isExplainerCallback = (data: unknown) => /^xp(pub|push|del|re):/.test(String(data ?? ''));

const SYSTEM = `You are a senior engineer and editor at TheBulletinBriefs writing "how it actually works" explainers for Indian students, exam aspirants and curious readers.
Accuracy rules (critical):
- Explain mechanisms. Use a figure, date, price, range or specification ONLY when you are certain it is published by one of the named official sources, and name that source in the same sentence. If you are not certain, describe it in words without a number.
- Never invent statistics, quotes, test results or names of systems. Never claim first-hand testing.
- Link each named official source once, to its main official website, as <a href="https://..." rel="noopener">Name</a>. Do not guess deep page addresses.
- Banned phrases: "In today's fast-paced/digital world", "ever-evolving", "delve into", "let's dive in", "game-changer", "in the realm of", "In conclusion".
Structure of the body, in this order:
1. <div class="geo-quick-answer"><p>...</p></div> — 100-150 words that fully answer the target question on their own.
2. Core mechanics (500-700 words): <h2>/<h3> phrased as the questions people search, one <pre class="mermaid">...</pre> diagram of the process, and a <table class="geo-facts"> with <thead> that summarises the stages or components.
3. <h2> for the exam syllabus and industry takeaway: where this appears in the stated syllabus and which concepts to revise.
4. <h2>Key terms</h2> glossary as a <ul> of <li><strong>Term</strong>: meaning</li>, then one short paragraph that links to the cross-section pages given.
5. <h2>Frequently asked questions</h2> with 4-5 <h3> questions.
HTML rules: <h2>/<h3>, <p>, <ul>/<ol>, <table>, <strong>. Mermaid must be valid; quote every label, e.g. A["Radar (X-band)"]; no HTML inside Mermaid.
No <img>, no <h1>, no inline styles, no scripts. Internal links ONLY from the list given, copied exactly, each with a descriptive anchor that is not the bare address.`;

async function ai(system: string, prompt: string): Promise<string> {
  const gateway = createLovableAiGatewayProvider(await aiKey());
  const result = streamText({ model: gateway(AI_MODEL), system, prompt, providerOptions: { lovable: { reasoningEffort: 'low' } } });
  return await result.text;
}

export async function importExplainerPlan(supabase: SupabaseClient): Promise<number> {
  const { error } = await supabase.from(TABLE).upsert(PLAN as any[], { onConflict: 'code', ignoreDuplicates: true });
  if (error) throw new Error(`Import failed: ${error.message}`);
  const { count } = await supabase.from(TABLE).select('id', { count: 'exact', head: true });
  return count ?? 0;
}

const ICON: Record<string, string> = { published: '✅', drafted: '📝', drafting: '⏳', backlog: '▫️' };

async function status(supabase: SupabaseClient, chatId: number | string, send: Send) {
  const { data } = await supabase.from(TABLE).select('pillar, pillar_name, status').limit(500);
  if (!data?.length) return send(chatId, 'The explainer plan is not loaded yet. Send /explainer import.');
  const pillars = new Map<string, { name: string; total: number; done: number; drafted: number }>();
  for (const r of data) {
    const p = pillars.get(r.pillar) ?? { name: r.pillar_name, total: 0, done: 0, drafted: 0 };
    p.total++;
    if (r.status === 'published') p.done++;
    if (r.status === 'drafted' || r.status === 'drafting') p.drafted++;
    pillars.set(r.pillar, p);
  }
  const lines = [...pillars.values()].map((p) => `• ${escapeHtml(p.name)}: ✅ ${p.done} live · 📝 ${p.drafted} awaiting review · ${p.total} planned`);
  await send(chatId, ['⚙️ <b>Explainer progress</b>', '', ...lines, '', EXPLAINER_HELP].join('\n'));
}

async function plan(supabase: SupabaseClient, chatId: number | string, send: Send, arg: string) {
  const { data } = await supabase.from(TABLE).select('code, pillar, pillar_name, title, status').order('priority', { ascending: false }).limit(500);
  const rows = (data ?? []).filter((r) => matchesPillar(arg, r));
  if (!rows.length) return send(chatId, 'No such pillar. Try: /explainer plan sports (or defence, fintech, career).');
  const out: string[] = [];
  let last = '';
  for (const r of [...rows].sort((a, b) => a.pillar.localeCompare(b.pillar))) {
    if (r.pillar !== last) { out.push('', `<b>${escapeHtml(r.pillar_name)}</b>`); last = r.pillar; }
    out.push(`${ICON[r.status] ?? '▫️'} <code>${escapeHtml(r.code)}</code> ${escapeHtml(r.title)}`);
  }
  await send(chatId, ['⚙️ <b>Explainer topics</b>', ...out].join('\n').slice(0, 4000));
}

async function nextRow(supabase: SupabaseClient) {
  const { data } = await supabase.from(TABLE).select('*').eq('status', 'backlog').order('priority', { ascending: false }).order('code').limit(1);
  return data?.[0] ?? null;
}

async function resolveAuthor(supabase: SupabaseClient, username: string): Promise<{ author: string; author_id: string | null }> {
  const { data } = await supabase.from('profiles').select('id, full_name').eq('username', username).maybeSingle();
  return data?.id && data.full_name?.trim() ? { author: data.full_name.trim(), author_id: data.id } : { author: DESK, author_id: null };
}

/** Pages the article may link to: the blueprint's cross-section pages and its related live articles. */
async function linkTargets(supabase: SupabaseClient, q: any) {
  const bridges: Bridge[] = Array.isArray(q.bridges) ? q.bridges : [];
  const slugs: string[] = Array.isArray(q.related_slugs) ? q.related_slugs.map(String) : [];
  let related: { path: string; label: string }[] = [];
  if (slugs.length) {
    const { data } = await supabase.from('articles').select('slug, title').eq('published', true).in('slug', slugs);
    related = (data ?? []).map((a) => ({ path: `/article/${a.slug}`, label: a.title }));
  }
  return { bridges, related };
}

/** Source links that answer "not found" lose their link (the words stay). */
async function deadLinks(urls: string[]): Promise<string[]> {
  const dead: string[] = [];
  await Promise.all(urls.slice(0, 12).map(async (url) => {
    try {
      const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TheBulletinBriefsLinkCheck/1.0)' } });
      await res.body?.cancel();
      if (res.status === 404 || res.status === 410) dead.push(url);
    } catch { /* slow or blocking sites are kept; only a clear "not found" removes a link */ }
  }));
  return dead;
}

function gateFor(q: any, html: string) {
  return explainerIssues(html, Array.isArray(q.bridges) ? q.bridges : []);
}

function draftCard(q: any, art: { title: string; slug: string; content: string; author?: string | null }, image: string | null, section: string) {
  const html = String(art.content ?? '');
  const gate = gateFor(q, html);
  const diagrams = (html.match(/class="mermaid"/g) ?? []).length;
  return [
    '📝 <b>Explainer draft ready</b> — private, nothing is live',
    '',
    `<b>${escapeHtml(art.title)}</b>`,
    `⚙️ ${escapeHtml(q.pillar_name)} · <code>${escapeHtml(q.code)}</code>`,
    `📂 ${escapeHtml(section)} · ✍️ ${escapeHtml(art.author ?? DESK)}`,
    `🔗 /article/${escapeHtml(art.slug)}`,
    `📄 ${gate.words} words · 📊 ${diagrams} diagram${diagrams === 1 ? '' : 's'} · 🔗 ${internalLinkPaths(html).length} site links · 🏛 ${externalLinks(html).length} source links`,
    gate.blocking.length ? `⛔ Fix before publishing (tap Regenerate): ${escapeHtml(gate.blocking.join('; '))}` : '✅ Quality gate passed',
    ...(gate.warnings.length ? [`⚠️ ${escapeHtml(gate.warnings.join('; '))}`] : []),
    image ? '🖼 Featured image ✅ (Discover-ready)' : `⚠️ <b>Image required</b> — reply to this message with a landscape photo (min 1200px wide) or send /explainer image ${escapeHtml(q.code)} &lt;link&gt;`,
    '',
    'Check every figure against the linked official sources before publishing.',
  ].join('\n');
}

function buttons(id: string, canPublish: boolean) {
  return { inline_keyboard: [
    ...(canPublish ? [[{ text: '✅ Publish', callback_data: `xppub:${id}` }, { text: '🔔 Publish + push', callback_data: `xppush:${id}` }]] : []),
    [{ text: '🔁 Regenerate', callback_data: `xpre:${id}` }, { text: '🗑 Discard', callback_data: `xpdel:${id}` }],
  ] };
}

async function sectionName(supabase: SupabaseClient, q: any): Promise<{ id: string; label: string }> {
  const { data: cat } = await supabase.from('categories').select('id, name, parent_id').eq('slug', q.subcategory_slug).maybeSingle();
  if (!cat) throw new Error(`Section ${q.subcategory_slug} not found.`);
  const { data: parent } = cat.parent_id ? await supabase.from('categories').select('name').eq('id', cat.parent_id).maybeSingle() : { data: null };
  return { id: cat.id, label: parent?.name ? `${parent.name} › ${cat.name}` : cat.name };
}

async function draftRow(supabase: SupabaseClient, chatId: number | string, send: Send, q: any) {
  await supabase.from(TABLE).update({ status: 'drafting', last_error: null }).eq('id', q.id);
  await send(chatId, `✍️ Drafting <b>${escapeHtml(q.title)}</b>…`);
  try {
    const section = await sectionName(supabase, q);
    const { bridges, related } = await linkTargets(supabase, q);
    const allowed = [...bridges.map((b) => b.path), ...related.map((r) => r.path)];
    const sources: string[] = Array.isArray(q.primary_sources) ? q.primary_sources.map(String) : [];
    const prompt = [
      `Today is ${new Date().toISOString().slice(0, 10)}.`,
      `Working title: "${q.title}"`,
      `Target search question: "${q.target_query}"`,
      `Pillar: ${q.pillar_name}. Published in: ${section.label}.`,
      `What to explain (mechanisms only, add no figures of your own): ${q.angle}`,
      `Diagram: one Mermaid "${q.diagram}" diagram of the process.`,
      `Syllabus and industry anchor: ${q.syllabus_anchor}`,
      `Official sources to name and link (main website only): ${sources.join('; ') || 'the organisation that runs the system'}`,
      `Cross-section pages — link at least two of them inside sentences, all of them if natural:\n${bridges.map((b) => `- ${b.path} — ${b.label}`).join('\n')}`,
      related.length ? `Live articles on the same subject — link each once where relevant and do not repeat their news content:\n${related.map((r) => `- ${r.path} — ${r.label}`).join('\n')}` : '',
      `Minimum ${EXPLAINER_MIN_WORDS} words.`,
      '',
      'Respond EXACTLY in this format:',
      '<<<META>>>',
      '{"title":"<=65 chars, no year","meta_title":"<=60 chars","meta_description":"<=155 chars","excerpt":"1-2 sentences","keywords":["..."],"faq":[{"q":"...","a":"..."}]}',
      '<<<HTML>>>',
      '<div class="geo-quick-answer">...</div> ...full article body...',
    ].filter(Boolean).join('\n');

    const clean = async (raw: string) => {
      const parsed = parseExplainerDraft(raw);
      if (!parsed) return null;
      let html = keepAllowedLinks(parsed.html, allowed).html;
      const dead = await deadLinks(externalLinks(html));
      if (dead.length) html = unwrapLinks(html, dead);
      return { meta: parsed.meta, html };
    };

    let draft = await clean(await ai(SYSTEM, prompt));
    const firstIssues = draft ? gateFor(q, draft.html).blocking : ['The answer was not in the two-part format'];
    if (firstIssues.length) {
      // One retry that names the problems; whichever attempt is better is kept.
      const retry = await clean(await ai(SYSTEM, `${prompt}\n\nYour previous attempt had these problems, fix all of them: ${firstIssues.join('; ')}.\nOutput ONLY the two sections: the line <<<META>>> with the JSON object, then the line <<<HTML>>> with the HTML. No code fences, no commentary.`));
      if (retry && (!draft || gateFor(q, retry.html).blocking.length <= firstIssues.length)) draft = retry;
    }
    if (!draft) throw new Error('The AI response was not in the expected format (tried twice).');
    const { meta, html } = draft;
    const gate = gateFor(q, html);

    let slug = explainerSlug(q.title);
    const { data: clash } = await supabase.from('articles').select('id').eq('slug', slug).maybeSingle();
    if (clash && clash.id !== q.article_id) slug = `${slug}-explained`;

    const author = await resolveAuthor(supabase, q.author_username);
    const faq = Array.isArray(meta.faq) ? meta.faq.slice(0, 6) : [];
    const row = {
      title: String(meta.title || q.title).slice(0, 180),
      slug,
      content: html,
      excerpt: String(meta.excerpt ?? '').slice(0, 500),
      ...author,
      category_id: section.id,
      image_url: null,
      meta_title: String(meta.meta_title || meta.title || q.title).slice(0, 60),
      meta_description: String(meta.meta_description ?? '').slice(0, 155),
      primary_keyword: q.target_query,
      seo_keywords: Array.isArray(meta.keywords) ? meta.keywords.slice(0, 10).map(String) : [q.target_query],
      tags: ['How It Works', q.pillar_name],
      published: false,
      status: 'draft',
      published_at: null,
      reading_time: Math.max(1, Math.ceil(gate.words / 200)),
      language: 'en',
      faq_schema: faq.length ? {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map((f: any) => ({ '@type': 'Question', name: String(f.q), acceptedAnswer: { '@type': 'Answer', text: String(f.a) } })),
      } : null,
    };

    if (q.article_id) await supabase.from('articles').delete().eq('id', q.article_id).eq('published', false);
    const { data: art, error } = await supabase.from('articles').insert(row).select('id').single();
    if (error || !art) throw new Error(`Could not save draft: ${error?.message}`);

    const card = await send(chatId, draftCard(q, row, null, section.label), { reply_markup: buttons(q.id, false) });
    await supabase.from(TABLE).update({
      status: 'drafted', article_id: art.id, drafted_at: new Date().toISOString(),
      tg_chat_id: card?.chat?.id ?? Number(chatId), tg_message_id: card?.message_id ?? null,
    }).eq('id', q.id);
    return 'drafted';
  } catch (e) {
    await supabase.from(TABLE).update({ status: 'backlog', last_error: String((e as Error)?.message ?? e).slice(0, 400) }).eq('id', q.id);
    throw e;
  }
}

async function attachImage(supabase: SupabaseClient, tg: Tg, q: any, imageUrl: string, send: Send, chatId: number | string) {
  await supabase.from('articles').update({ image_url: imageUrl }).eq('id', q.article_id).eq('published', false);
  const { data: art } = await supabase.from('articles').select('title, slug, content, author').eq('id', q.article_id).maybeSingle();
  if (!art) return send(chatId, '⚠️ The draft for this topic no longer exists. Send /explainer draft ' + escapeHtml(q.code));
  const ready = gateFor(q, String(art.content)).blocking.length === 0;
  if (q.tg_message_id) {
    const section = await sectionName(supabase, q).catch(() => ({ label: q.subcategory_slug }));
    await tg('editMessageText', {
      chat_id: q.tg_chat_id ?? chatId, message_id: q.tg_message_id, parse_mode: 'HTML', disable_web_page_preview: true,
      text: draftCard(q, art, imageUrl, section.label), reply_markup: buttons(q.id, ready),
    });
  }
  await send(chatId, ready ? '🖼 Image attached. The Publish button is now on the draft card.' : '🖼 Image attached. The draft still has problems listed on its card — tap Regenerate, then add the image again.');
}

async function imageFromUrl(url: string): Promise<string | null> {
  const res = await fetch(url);
  if (!res.ok) return `Could not open the image (${res.status}).`;
  return discoverIssue(imageSize(new Uint8Array(await res.arrayBuffer())));
}

/** Reply-with-photo handler. Returns true when the message was for an explainer draft. */
export async function handleExplainerPhoto(supabase: SupabaseClient, msg: any, send: Send, tg: Tg): Promise<boolean> {
  const replyId = msg.reply_to_message?.message_id;
  const fileId = msg.photo?.length ? msg.photo[msg.photo.length - 1].file_id : msg.document?.mime_type?.startsWith('image/') ? msg.document.file_id : null;
  if (!replyId || !fileId) return false;
  const { data: q } = await supabase.from(TABLE).select('*').eq('tg_message_id', replyId).eq('status', 'drafted').maybeSingle();
  if (!q) return false;
  const chatId = msg.chat.id;
  const file = await tg('getFile', { file_id: fileId });
  if (!file?.file_path) { await send(chatId, '⚠️ Could not read that photo.'); return true; }
  const res = await fetch(`https://api.telegram.org/file/bot${await bulletinToken()}/${file.file_path}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const issue = discoverIssue(imageSize(bytes));
  if (issue) { await send(chatId, `⚠️ ${escapeHtml(issue)}\nTip: send it as a file (not compressed) to keep full size.`); return true; }
  const ext = file.file_path.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `explainer/${String(q.code).toLowerCase()}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('article-images').upload(path, bytes, { contentType: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg', upsert: true });
  if (error) { await send(chatId, `⚠️ Upload failed: ${escapeHtml(error.message)}`); return true; }
  const { data: pub } = supabase.storage.from('article-images').getPublicUrl(path);
  await attachImage(supabase, tg, q, pub.publicUrl, send, chatId);
  return true;
}

/** "spt-01" and "EXP-SPT-01" both name the same topic. */
function fullCode(arg: string): string {
  const c = arg.trim().toUpperCase();
  return c.startsWith('EXP-') ? c : `EXP-${c}`;
}

export async function handleExplainerCommand(supabase: SupabaseClient, chatId: number | string, arg: string, send: Send, tg: Tg) {
  const [sub, a, b] = arg.trim().split(/\s+/);
  const failed = (q: any) => (e: any) =>
    send(chatId, `⚠️ Could not draft <b>${escapeHtml(q.title)}</b>: ${escapeHtml(String(e?.message ?? e).slice(0, 300))}\nSend /explainer draft ${escapeHtml(q.code)} to try again.`);
  switch ((sub ?? '').toLowerCase()) {
    case 'import': return send(chatId, `📥 Explainer plan loaded — ${await importExplainerPlan(supabase)} planned topics.`);
    case 'plan': return plan(supabase, chatId, send, a ?? '');
    case 'next': {
      const q = await nextRow(supabase);
      if (!q) return send(chatId, 'Every planned explainer is drafted or live.');
      return draftRow(supabase, chatId, send, q).catch(failed(q));
    }
    case 'draft': {
      if (!a) return send(chatId, 'Usage: /explainer draft EXP-SPT-01');
      const { data: q } = await supabase.from(TABLE).select('*').eq('code', fullCode(a)).maybeSingle();
      if (!q) return send(chatId, 'Not in the plan. See /explainer plan');
      if (q.status === 'published') return send(chatId, 'Already published.');
      return draftRow(supabase, chatId, send, q).catch(failed(q));
    }
    case 'image': {
      if (!a || !b || !/^https:\/\//.test(b)) return send(chatId, 'Usage: /explainer image EXP-SPT-01 https://…/image.jpg');
      const { data: q } = await supabase.from(TABLE).select('*').eq('code', fullCode(a)).eq('status', 'drafted').maybeSingle();
      if (!q) return send(chatId, 'No open draft with that code.');
      const issue = await imageFromUrl(b);
      if (issue) return send(chatId, `⚠️ ${escapeHtml(issue)}`);
      return attachImage(supabase, tg, q, b, send, chatId);
    }
    default: return status(supabase, chatId, send);
  }
}

export async function handleExplainerButton(supabase: SupabaseClient, cq: any, send: Send, tg: Tg) {
  const [action, id] = String(cq.data ?? '').split(':');
  const answer = (text: string, alert = false) => tg('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: alert });
  if (!(await adminTelegramIds()).includes(String(cq.from?.id))) return answer('You are not allowed to do this.', true);
  const chatId = cq.message?.chat?.id;
  const { data: q } = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (!q) return answer('This item no longer exists.');
  const edit = (text: string) => cq.message?.message_id && tg('editMessageText', { chat_id: chatId, message_id: cq.message.message_id, text, parse_mode: 'HTML', disable_web_page_preview: true });

  if (action === 'xpre') {
    if (q.status === 'published') return answer('Already published.');
    if (q.status === 'drafting') return answer('A draft is already being written.');
    await answer('Regenerating…');
    return draftRow(supabase, chatId, send, q);
  }
  if (q.status !== 'drafted' || !q.article_id) return answer('Already handled.');

  if (action === 'xpdel') {
    await supabase.from('articles').delete().eq('id', q.article_id).eq('published', false);
    await supabase.from(TABLE).update({ status: 'backlog', article_id: null, tg_message_id: null }).eq('id', q.id);
    await answer('Discarded');
    return edit(`🗑 <b>Discarded</b> — ${escapeHtml(q.code)} is back in the queue.`);
  }

  if (action === 'xppub' || action === 'xppush') {
    const { data: art } = await supabase.from('articles').select('image_url, content').eq('id', q.article_id).maybeSingle();
    if (!art) return answer('The draft no longer exists.', true);
    if (!art.image_url) return answer('Add a featured image (landscape, min 1200px wide) first.', true);
    // The draft may have been edited in the admin since the card was sent, so the gate runs again.
    const blocking = gateFor(q, String(art.content)).blocking;
    if (blocking.length) return answer(`Fix first: ${blocking.join('; ')}`.slice(0, 190), true);

    const now = new Date().toISOString();
    const { data: rows, error } = await supabase.from('articles').update({ published: true, status: 'published', published_at: now })
      .eq('id', q.article_id).eq('published', false).select('id, slug, title');
    if (error || !rows?.length) return answer('Publishing failed or already handled.', true);
    await supabase.from(TABLE).update({ status: 'published', published_at: now }).eq('id', q.id);

    const { error: ie } = await supabase.functions.invoke('google-index-now', { body: { articleId: q.article_id, pageType: 'article', action: 'publish' } });
    let pushNote = '';
    if (action === 'xppush') {
      const { error: pe } = await supabase.functions.invoke('send-onesignal-notification', { body: { articleId: q.article_id } });
      pushNote = pe ? '\n⚠️ Push notification failed.' : '\n🔔 Push notification sent.';
    }
    await answer('Published ✅');
    await edit(`✅ <b>Published</b> — ${escapeHtml(rows[0].title)}\n🔗 ${SITE_URL}/article/${escapeHtml(rows[0].slug)}\n⚙️ ${escapeHtml(q.pillar_name)}\n${ie ? '⚠️ Index request failed; the sitemap will pick it up.' : '📡 Sent to Google for indexing.'}${pushNote}`);
    // Companion Web Story: built free from the article and sent as its own review card.
    return proposeStory(supabase, send, chatId, q.article_id).catch((e) => console.error('explainer story card failed', e));
  }
  return answer('Unknown action.');
}

/**
 * Scheduled, paced drafting (pg_cron, daily). One draft per run: skips while a draft awaits
 * review, within the daily gap, or after an AI credit error until an admin drafts manually.
 */
export async function explainerPulse(supabase: SupabaseClient, send: Send): Promise<Record<string, unknown>> {
  const ids = await adminTelegramIds();
  if (!ids.length) return { ok: false, skipped: 'no admins configured' };
  const [{ count: awaitingReview }, { data: last }, { count: paused }, q] = await Promise.all([
    supabase.from(TABLE).select('id', { count: 'exact', head: true }).in('status', ['drafted', 'drafting']),
    supabase.from(TABLE).select('drafted_at').not('drafted_at', 'is', null).order('drafted_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from(TABLE).select('id', { count: 'exact', head: true }).like('last_error', 'PAUSED:%'),
    nextRow(supabase),
  ]);
  const skipped = explainerPulseSkip({ awaitingReview: awaitingReview ?? 0, lastDraftedAt: last?.drafted_at ?? null, paused: (paused ?? 0) > 0, backlog: q ? 1 : 0 });
  if (skipped) return { ok: true, skipped };
  try {
    await draftRow(supabase, ids[0], send, q);
    return { ok: true, drafted: q.code };
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    if (/402|403|credit|payment/i.test(msg)) {
      await supabase.from(TABLE).update({ last_error: `PAUSED: ${msg.slice(0, 300)}` }).eq('id', q.id);
      await send(ids[0], '⏸ Scheduled explainer drafting paused: AI credits/permission issue. Top up, then send /explainer next to resume.');
    } else {
      await send(ids[0], `⚠️ Scheduled explainer draft failed for <b>${escapeHtml(q.title)}</b>: ${escapeHtml(msg.slice(0, 300))}`);
    }
    return { ok: false, error: msg.slice(0, 200) };
  }
}
