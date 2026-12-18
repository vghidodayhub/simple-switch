/**
 * Exam Authority Engine — runs inside @thebulletinbriefsbot.
 *
 * Plan: exam_cluster_queries (exams × 6 siblings: pillar, syllabus, eligibility,
 * cutoff, preparation, pyq). Rules:
 *  - never duplicate: if a published article already covers the exam + topic,
 *    the row is marked "covered" and a GEO refresh of that URL is proposed instead
 *  - nothing goes live without a featured image ≥1200px wide (Google Discover)
 *  - on publish the article is linked to its exam in ExamBriefs and sent for indexing
 *  - dates/numbers are never invented; unconfirmed dates are labelled "expected"
 */
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { streamText } from 'npm:ai';
import { createLovableAiGatewayProvider } from '../_shared/ai-gateway.ts';
import { escapeHtml, slugify } from '../_shared/tg.ts';
import { adminTelegramIds, aiKey, bulletinToken } from '../_shared/connector_keys.ts';
import { discoverIssue, imageSize } from './image_size.ts';
import PLAN from './exam_plan.json' with { type: 'json' };
import { SIBLING_WORDS, examPattern, matchesSibling, nextYearLabel, parseExamDraft } from './exam_rules.ts';
import { proposeStory } from './web_story_agent.ts';
export { matchesSibling, nextYearLabel };

const SITE_URL = 'https://www.thebulletinbriefs.in';
const AI_MODEL = 'google/gemini-3.8-flash';
const EXAM_CATEGORY_SLUG = 'exam-updates';

type Send = (chatId: number | string, text: string, extra?: Record<string, unknown>) => Promise<any>;
type Tg = (method: string, body: Record<string, unknown>) => Promise<any>;
type Refresh = (chatId: number | string, slug: string) => Promise<unknown>;

export const EXAM_HELP = [
  '🎓 <b>Exam Authority Engine</b>',
  '/exam — coverage per category',
  '/exam plan ssc-gd — the 6 articles for one exam',
  '/exam next — draft the most important missing article',
  '/exam draft ssc-gd cutoff — draft one (pillar, syllabus, eligibility, cutoff, preparation, pyq)',
  '/exam image ssc-gd:cutoff &lt;image link&gt; — attach the featured image',
  'Or reply to a draft card with a photo (min 1200px wide).',
  '/exam import — load/refresh the exam plan',
].join('\n');

const LINK_TYPE: Record<string, string> = {
  pillar: 'notification', syllabus: 'syllabus', cutoff: 'cutoff', eligibility: 'news', preparation: 'news', pyq: 'news',
};

/** ExamBriefs hub category names the site already groups by. */
function hubCategory(sheetCategory: string): string {
  if (/bank/i.test(sheetCategory)) return 'Banking';
  if (/rail/i.test(sheetCategory)) return 'Railway';
  if (/defence/i.test(sheetCategory)) return 'Defence';
  if (/teach/i.test(sheetCategory)) return 'Teaching';
  if (/civil/i.test(sheetCategory)) return 'Civil Services';
  return sheetCategory;
}

async function ai(system: string, prompt: string): Promise<string> {
  const gateway = createLovableAiGatewayProvider(await aiKey());
  const result = streamText({ model: gateway(AI_MODEL), system, prompt, providerOptions: { lovable: { reasoningEffort: 'low' } } });
  return await result.text;
}

export async function importExamPlan(supabase: SupabaseClient): Promise<number> {
  const rows = PLAN as any[];
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await supabase.from('exam_cluster_queries').upsert(rows.slice(i, i + 100), { onConflict: 'code', ignoreDuplicates: true });
    if (error) throw new Error(`Import failed: ${error.message}`);
  }
  const { count } = await supabase.from('exam_cluster_queries').select('id', { count: 'exact', head: true });
  return count ?? 0;
}

async function existingArticles(supabase: SupabaseClient, examName: string) {
  const first = examName.split(/[\s/-]+/)[0];
  const { data } = await supabase.from('articles').select('id, slug, title')
    .eq('published', true).ilike('title', `%${first}%`).limit(500);
  return (data ?? []).filter((a) => examPattern(examName).test(`${a.title} ${a.slug.replace(/-/g, ' ')}`));
}

/** Marks the row covered when a live article already answers it. Returns that article. */
async function findCovering(supabase: SupabaseClient, q: any) {
  const arts = await existingArticles(supabase, q.exam_name);
  const hit = arts.find((a) => a.id !== q.article_id && matchesSibling(q.exam_name, q.sibling_type, a.title, a.slug));
  if (hit) await supabase.from('exam_cluster_queries').update({ status: 'covered', existing_article_id: hit.id }).eq('id', q.id);
  return hit ?? null;
}

async function status(supabase: SupabaseClient, chatId: number | string, send: Send) {
  const { data } = await supabase.from('exam_cluster_queries').select('category, status, exam_slug').limit(2000);
  if (!data?.length) return send(chatId, 'The exam plan is not loaded yet. Send /exam import.');
  const cats = new Map<string, { exams: Set<string>; total: number; done: number; covered: number; drafted: number }>();
  for (const r of data) {
    const c = cats.get(r.category) ?? { exams: new Set(), total: 0, done: 0, covered: 0, drafted: 0 };
    c.exams.add(r.exam_slug); c.total++;
    if (r.status === 'published') c.done++;
    if (r.status === 'covered') c.covered++;
    if (r.status === 'drafted') c.drafted++;
    cats.set(r.category, c);
  }
  const lines = [...cats.entries()].map(([cat, c]) =>
    `• ${escapeHtml(cat)}: ${c.exams.size} exams · ✅ ${c.done} new · ♻️ ${c.covered} already on site · 📝 ${c.drafted} · ${c.total} planned`);
  await send(chatId, [`🎓 <b>Exam coverage</b> (target year ${nextYearLabel()})`, '', ...lines, '', EXAM_HELP].join('\n'));
}

async function plan(supabase: SupabaseClient, chatId: number | string, send: Send, examSlug: string) {
  const { data } = await supabase.from('exam_cluster_queries').select('code, sibling_type, status, target_query')
    .eq('exam_slug', examSlug).order('priority', { ascending: false });
  if (!data?.length) return send(chatId, `No exam "${escapeHtml(examSlug)}" in the plan. Example: /exam plan ssc-gd`);
  const icon: Record<string, string> = { published: '✅', covered: '♻️', drafted: '📝', drafting: '⏳', backlog: '▫️' };
  await send(chatId, [`🎓 <b>${escapeHtml(examSlug)}</b>`, '', ...data.map((r) => `${icon[r.status] ?? '▫️'} ${escapeHtml(r.sibling_type)} — ${escapeHtml(r.target_query)}`),
    '', '♻️ = already on the site (refresh only, never rewritten as a new page)'].join('\n'));
}

async function nextRow(supabase: SupabaseClient) {
  const { data } = await supabase.from('exam_cluster_queries').select('*').eq('status', 'backlog')
    .order('priority', { ascending: false }).order('code').limit(1);
  return data?.[0] ?? null;
}

async function internalLinks(supabase: SupabaseClient, q: any) {
  const own = await existingArticles(supabase, q.exam_name);
  const links = own.slice(0, 12).map((a) => {
    const pillar = SIBLING_WORDS.pillar.test(a.title);
    return { url: `/article/${a.slug}`, title: a.title, relation: pillar ? 'PILLAR (must link)' : 'sibling' };
  });
  return links.sort((a, b) => (a.relation.startsWith('PILLAR') ? -1 : 0) - (b.relation.startsWith('PILLAR') ? -1 : 0)).slice(0, 8);
}

const SYSTEM = `You are the senior editor of TheBulletinBriefs Exam Research Desk, writing for Indian exam aspirants.
Accuracy rules (critical — Google E-E-A-T):
- Use only facts that are stable and officially published by the conducting body (exam pattern, subjects, marking, eligibility rules, official website).
- NEVER invent exact dates, vacancy numbers, cut-off marks or fees. If an upcoming date is not officially announced, write "Expected (tentative, based on the previous cycle)" and give only the month/quarter pattern of previous cycles.
- Past cut-offs and numbers: only include if you are certain; otherwise describe the trend qualitatively and tell readers to verify on the official website.
- Always name the official website for verification.
- Answer the main question directly in the first 2-3 sentences. The first 150-200 words must stand alone as a useful answer and include the most important verified facts; do not bury the answer under a generic introduction.
- Define the main exam, authority, or eligibility term in a clear, self-contained sentence on first use; avoid vague references that need surrounding paragraphs to make sense.
- Keep the title, meta description, quick answer, facts table, article body, and FAQs consistent. If a fact is not supported by the official information, omit it instead of guessing.
- Remove filler, repeated introductions, and generic claims; every paragraph must answer a real reader question or explain a verified fact.
HTML rules: <h2>/<h3> phrased as the questions students search, <p>, <ul>/<ol>, <table> with <thead>, <strong>.
Start with <div class="geo-quick-answer"><p>...</p></div> (40-80 words) that directly answers the target query, then a key facts table, then sections, then <h2>Frequently asked questions</h2> with 5 <h3> questions.
No <img>, no <h1>, no inline styles, no scripts. Internal links only from the list given, as <a href="/article/slug">descriptive anchor</a>.`;

async function draftRow(supabase: SupabaseClient, chatId: number | string, send: Send, q: any, refresh: Refresh) {
  const covering = await findCovering(supabase, q);
  if (covering) {
    await send(chatId, `♻️ <b>${escapeHtml(q.exam_name)} · ${escapeHtml(q.sibling_type)}</b> is already on the site:\n/article/${escapeHtml(covering.slug)}\nNo new page will be made — preparing a refresh of that article instead.`);
    await refresh(chatId, covering.slug);
    return 'covered';
  }

  const year = nextYearLabel();
  const target = String(q.target_query).replace(/20\d\d-\d\d/g, year);
  await supabase.from('exam_cluster_queries').update({ status: 'drafting', last_error: null }).eq('id', q.id);
  await send(chatId, `✍️ Drafting <b>${escapeHtml(target)}</b>…`);
  try {
    const links = await internalLinks(supabase, q);
    const today = new Date().toISOString().slice(0, 10);
    const prompt = [
      `Today is ${today}. Target exam cycle: ${year}. Mention "${year}" in the title, quick answer and headings where natural.`,
      `Target search query: "${target}"`,
      `Exam: ${q.exam_name}. Conducted by: ${q.conducted_by || 'see official notice'}. Purpose: ${q.purpose || '-'}. Category: ${q.category}.`,
      `Article type: ${q.sibling_type} (one article in a 6-article cluster: pillar guide, syllabus & pattern, eligibility, cut off, preparation, previous year papers). Stay strictly on this one topic and link to the others for the rest.`,
      links.length ? `Published pages on this exam you should link to:\n${links.map((l) => `- ${l.url} — ${l.title} [${l.relation}]`).join('\n')}` : 'No related pages are published yet; do not invent internal links.',
      'Minimum 1,200 words of genuinely useful content.',
      '',
      'Respond EXACTLY in this format:',
      '<<<META>>>',
      '{"title":"<=65 chars, includes the year","meta_title":"<=60 chars","meta_description":"<=155 chars","excerpt":"1-2 sentences","keywords":["..."],"faq":[{"q":"...","a":"..."}]}',
      '<<<HTML>>>',
      '<div class="geo-quick-answer">...</div> ...full article body...',
    ].join('\n');

    let parsed = parseExamDraft(await ai(SYSTEM, prompt));
    if (!parsed) {
      // One retry with a stricter reminder; models sometimes drop the markers.
      parsed = parseExamDraft(await ai(SYSTEM, `${prompt}\n\nIMPORTANT: Output ONLY the two sections. First the line <<<META>>> followed by the JSON object, then the line <<<HTML>>> followed by the HTML. No code fences, no commentary.`));
    }
    if (!parsed) throw new Error('The AI response was not in the expected format (tried twice).');
    const { meta, html } = parsed;
    const words = html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

    const { data: cat } = await supabase.from('categories').select('id').eq('slug', EXAM_CATEGORY_SLUG).maybeSingle();
    if (!cat) throw new Error(`Category ${EXAM_CATEGORY_SLUG} not found.`);

    // Evergreen slug: no years in the URL.
    let slug = slugify(`${q.exam_name} ${q.sibling_type === 'pyq' ? 'previous year question papers' : q.sibling_type === 'pillar' ? 'exam complete guide' : q.sibling_type === 'cutoff' ? 'cut off marks' : q.sibling_type}`);
    const { data: clash } = await supabase.from('articles').select('id').eq('slug', slug).maybeSingle();
    if (clash && clash.id !== q.article_id) slug = `${slug}-guide`;

    const faq = Array.isArray(meta.faq) ? meta.faq.slice(0, 8) : [];
    const row = {
      title: String(meta.title || target).slice(0, 180),
      slug,
      content: html,
      excerpt: String(meta.excerpt ?? '').slice(0, 500),
      author: 'TheBulletinBriefs Exam Research Desk',
      category_id: cat.id,
      image_url: null,
      meta_title: String(meta.meta_title || meta.title).slice(0, 60),
      meta_description: String(meta.meta_description ?? '').slice(0, 155),
      primary_keyword: target,
      seo_keywords: Array.isArray(meta.keywords) ? meta.keywords.slice(0, 10).map(String) : [target],
      tags: [q.exam_name, q.category].slice(0, 5),
      published: false,
      status: 'draft',
      published_at: null,
      reading_time: Math.max(1, Math.ceil(words / 200)),
      language: 'en',
      faq_schema: faq.length ? {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map((f: any) => ({ '@type': 'Question', name: String(f.q), acceptedAnswer: { '@type': 'Answer', text: String(f.a) } })),
      } : null,
    };

    if (q.article_id) await supabase.from('articles').delete().eq('id', q.article_id).eq('published', false);
    const { data: art, error } = await supabase.from('articles').insert(row).select('id').single();
    if (error || !art) throw new Error(`Could not save draft: ${error?.message}`);

    const card = await send(chatId, draftCard(q, row.title, slug, words, links.length, null), { reply_markup: buttons(q.id, false) });
    await supabase.from('exam_cluster_queries').update({
      status: 'drafted', article_id: art.id, drafted_at: new Date().toISOString(),
      tg_chat_id: card?.chat?.id ?? Number(chatId), tg_message_id: card?.message_id ?? null,
    }).eq('id', q.id);
    return 'drafted';
  } catch (e) {
    await supabase.from('exam_cluster_queries').update({ status: 'backlog', last_error: String((e as Error)?.message ?? e).slice(0, 400) }).eq('id', q.id);
    throw e;
  }
}

function draftCard(q: any, title: string, slug: string, words: number, links: number, image: string | null) {
  return [
    '📝 <b>Exam draft ready</b> — private, nothing is live',
    '',
    `<b>${escapeHtml(title)}</b>`,
    `🎓 ${escapeHtml(q.exam_name)} · ${escapeHtml(q.sibling_type)} · <code>${escapeHtml(q.code)}</code>`,
    `🔗 /article/${escapeHtml(slug)} (no year in the link)`,
    `📄 ${words} words · 🔗 ${links} internal links · 🎯 ${nextYearLabel()} cycle`,
    image ? '🖼 Featured image ✅ (Discover-ready)' : '⚠️ <b>Image required</b> — reply to this message with a landscape photo (min 1200px wide) or send /exam image ' + escapeHtml(q.code) + ' &lt;link&gt;',
    '',
    'Check dates and numbers against the official website before publishing.',
  ].join('\n');
}

function buttons(id: string, hasImage: boolean) {
  return { inline_keyboard: [
    ...(hasImage ? [[{ text: '✅ Publish', callback_data: `expub:${id}` }, { text: '🔔 Publish + push', callback_data: `expush:${id}` }]] : []),
    [{ text: '🔁 Regenerate', callback_data: `exre:${id}` }, { text: '🗑 Discard', callback_data: `exdel:${id}` }],
  ] };
}

async function attachImage(supabase: SupabaseClient, tg: Tg, q: any, imageUrl: string, send: Send, chatId: number | string) {
  await supabase.from('articles').update({ image_url: imageUrl }).eq('id', q.article_id).eq('published', false);
  const { data: art } = await supabase.from('articles').select('title, slug, content').eq('id', q.article_id).maybeSingle();
  if (q.tg_message_id && art) {
    const words = String(art.content ?? '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    await tg('editMessageText', {
      chat_id: q.tg_chat_id ?? chatId, message_id: q.tg_message_id, parse_mode: 'HTML', disable_web_page_preview: true,
      text: draftCard(q, art.title, art.slug, words, (String(art.content).match(/href="\/article\//g) ?? []).length, imageUrl),
      reply_markup: buttons(q.id, true),
    });
  }
  await send(chatId, '🖼 Image attached. The Publish button is now on the draft card.');
}

async function imageFromUrl(url: string): Promise<string | null> {
  const res = await fetch(url);
  if (!res.ok) return `Could not open the image (${res.status}).`;
  return discoverIssue(imageSize(new Uint8Array(await res.arrayBuffer())));
}

/** Reply-with-photo handler. Returns true when the message was for an exam draft. */
export async function handleExamPhoto(supabase: SupabaseClient, msg: any, send: Send, tg: Tg): Promise<boolean> {
  const replyId = msg.reply_to_message?.message_id;
  const fileId = msg.photo?.length ? msg.photo[msg.photo.length - 1].file_id : msg.document?.mime_type?.startsWith('image/') ? msg.document.file_id : null;
  if (!replyId || !fileId) return false;
  const { data: q } = await supabase.from('exam_cluster_queries').select('*').eq('tg_message_id', replyId).eq('status', 'drafted').maybeSingle();
  if (!q) return false;
  const chatId = msg.chat.id;
  const file = await tg('getFile', { file_id: fileId });
  if (!file?.file_path) { await send(chatId, '⚠️ Could not read that photo.'); return true; }
  const res = await fetch(`https://api.telegram.org/file/bot${await bulletinToken()}/${file.file_path}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const issue = discoverIssue(imageSize(bytes));
  if (issue) { await send(chatId, `⚠️ ${escapeHtml(issue)}\nTip: send it as a file (not compressed) to keep full size.`); return true; }
  const ext = file.file_path.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `exam/${q.exam_slug}-${q.sibling_type}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('article-images').upload(path, bytes, { contentType: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg', upsert: true });
  if (error) { await send(chatId, `⚠️ Upload failed: ${escapeHtml(error.message)}`); return true; }
  const { data: pub } = supabase.storage.from('article-images').getPublicUrl(path);
  await attachImage(supabase, tg, q, pub.publicUrl, send, chatId);
  return true;
}

export async function handleExamCommand(supabase: SupabaseClient, chatId: number | string, arg: string, send: Send, tg: Tg, refresh: Refresh) {
  const [sub, a, b] = arg.trim().split(/\s+/);
  switch ((sub ?? '').toLowerCase()) {
    case 'import': return send(chatId, `📥 Exam plan loaded — ${await importExamPlan(supabase)} planned articles.`);
    case 'plan': return a ? plan(supabase, chatId, send, a.toLowerCase()) : send(chatId, 'Usage: /exam plan ssc-gd');
    case 'next': {
      const q = await nextRow(supabase);
      if (!q) return send(chatId, 'Nothing left in the exam backlog.');
      return draftRow(supabase, chatId, send, q, refresh).catch((e) =>
        send(chatId, `⚠️ Could not draft <b>${escapeHtml(q.exam_name)} · ${escapeHtml(q.sibling_type)}</b>: ${escapeHtml(String(e?.message ?? e).slice(0, 300))}\nSend /exam next to try again.`));
    }
    case 'draft': {
      if (!a || !b) return send(chatId, 'Usage: /exam draft ssc-gd cutoff');
      const { data: q } = await supabase.from('exam_cluster_queries').select('*').eq('code', `${a.toLowerCase()}:${b.toLowerCase()}`).maybeSingle();
      if (!q) return send(chatId, `Not in the plan. See /exam plan ${escapeHtml(a)}`);
      if (q.status === 'published') return send(chatId, 'Already published.');
      return draftRow(supabase, chatId, send, q, refresh);
    }
    case 'image': {
      if (!a || !b || !/^https:\/\//.test(b)) return send(chatId, 'Usage: /exam image ssc-gd:cutoff https://…/image.jpg');
      const { data: q } = await supabase.from('exam_cluster_queries').select('*').eq('code', a.toLowerCase()).eq('status', 'drafted').maybeSingle();
      if (!q) return send(chatId, 'No open draft with that code.');
      const issue = await imageFromUrl(b);
      if (issue) return send(chatId, `⚠️ ${escapeHtml(issue)}`);
      return attachImage(supabase, tg, q, b, send, chatId);
    }
    default: return status(supabase, chatId, send);
  }
}

export async function handleExamButton(supabase: SupabaseClient, cq: any, send: Send, tg: Tg, refresh: Refresh) {
  const [action, id] = String(cq.data ?? '').split(':');
  const answer = (text: string, alert = false) => tg('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: alert });
  if (!(await adminTelegramIds()).includes(String(cq.from?.id))) return answer('You are not allowed to do this.', true);
  const chatId = cq.message?.chat?.id;
  const { data: q } = await supabase.from('exam_cluster_queries').select('*').eq('id', id).maybeSingle();
  if (!q) return answer('This item no longer exists.');
  const edit = (text: string) => cq.message?.message_id && tg('editMessageText', { chat_id: chatId, message_id: cq.message.message_id, text, parse_mode: 'HTML', disable_web_page_preview: true });

  if (action === 'exre') {
    if (q.status === 'published') return answer('Already published.');
    await answer('Regenerating…');
    return draftRow(supabase, chatId, send, q, refresh);
  }
  if (q.status !== 'drafted' || !q.article_id) return answer('Already handled.');

  if (action === 'exdel') {
    await supabase.from('articles').delete().eq('id', q.article_id).eq('published', false);
    await supabase.from('exam_cluster_queries').update({ status: 'backlog', article_id: null, tg_message_id: null }).eq('id', q.id);
    await answer('Discarded');
    return edit(`🗑 <b>Discarded</b> — ${escapeHtml(q.code)} is back in the queue.`);
  }

  if (action === 'expub' || action === 'expush') {
    const { data: art } = await supabase.from('articles').select('image_url').eq('id', q.article_id).maybeSingle();
    if (!art?.image_url) return answer('Add a featured image (min 1200px wide) first.', true);
    // Last check: someone may have published the same topic meanwhile.
    const dup = (await existingArticles(supabase, q.exam_name)).find((a) => a.id !== q.article_id && matchesSibling(q.exam_name, q.sibling_type, a.title, a.slug));
    if (dup) return answer(`Already covered by /article/${dup.slug} — discard this draft.`, true);

    const now = new Date().toISOString();
    const { data: rows, error } = await supabase.from('articles').update({ published: true, status: 'published', published_at: now })
      .eq('id', q.article_id).eq('published', false).select('id, slug, title');
    if (error || !rows?.length) return answer('Publishing failed or already handled.', true);
    await supabase.from('exam_cluster_queries').update({ status: 'published', published_at: now }).eq('id', q.id);

    // ExamBriefs: make sure the exam has a hub, then link the article to it.
    let { data: exam } = await supabase.from('exam_master').select('id').eq('slug', q.exam_master_slug).maybeSingle();
    if (!exam) {
      const { data: created } = await supabase.from('exam_master').insert({
        slug: q.exam_master_slug, exam_name: q.exam_name, category: hubCategory(q.category),
        organization: q.conducted_by || null, short_description: q.purpose || null, priority: 0, status: 'active',
      }).select('id').single();
      exam = created;
    }
    if (exam) await supabase.from('exam_article_links').insert({ exam_id: exam.id, article_id: q.article_id, content_type: LINK_TYPE[q.sibling_type] ?? 'news' });

    const { error: ie } = await supabase.functions.invoke('google-index-now', { body: { articleId: q.article_id, pageType: 'article', action: 'publish' } });
    let pushNote = '';
    if (action === 'expush') {
      const { error: pe } = await supabase.functions.invoke('send-onesignal-notification', { body: { articleId: q.article_id } });
      pushNote = pe ? '\n⚠️ Push notification failed.' : '\n🔔 Push notification sent.';
    }
    await answer('Published ✅');
    await edit(`✅ <b>Published</b> — ${escapeHtml(rows[0].title)}\n🔗 ${SITE_URL}/article/${escapeHtml(rows[0].slug)}\n🎓 Linked to ExamBriefs: ${escapeHtml(q.exam_name)}\n${ie ? '⚠️ Index request failed; the sitemap will pick it up.' : '📡 Sent to Google for indexing.'}${pushNote}`);
    // Web Story card, only when the article has enough material for one (silent otherwise).
    return proposeStory(supabase, send, cq.message?.chat?.id, q.article_id, true).catch((e) => console.error('exam story card failed', e));
  }
  return answer('Unknown action.');
}

/** Daily (11:00 IST): one exam draft; skips while one awaits review. */
export async function examPulse(supabase: SupabaseClient, send: Send, refresh: Refresh): Promise<Record<string, unknown>> {
  const ids = await adminTelegramIds();
  if (!ids.length) return { ok: false, skipped: 'no admins configured' };
  const { count } = await supabase.from('exam_cluster_queries').select('id', { count: 'exact', head: true });
  if (!count) await importExamPlan(supabase);
  const { data: pending } = await supabase.from('exam_cluster_queries').select('id').in('status', ['drafted', 'drafting']).limit(1);
  if (pending?.length) return { ok: true, skipped: 'draft awaiting review' };
  // Skip past topics already on the site silently, so the daily slot goes to a genuinely new article.
  for (let i = 0; i < 10; i++) {
    const q = await nextRow(supabase);
    if (!q) return { ok: true, skipped: 'backlog empty' };
    if (await findCovering(supabase, q)) continue;
    try {
      await draftRow(supabase, Number(ids[0]), send, q, refresh);
      return { ok: true, drafted: q.code };
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      if (/402|403|credit|payment/i.test(msg)) await send(ids[0], '⏸ Exam drafting paused: AI credits issue. Top up, then send /exam next.');
      return { ok: false, error: msg.slice(0, 200) };
    }
  }
  return { ok: true, skipped: 'only covered topics found this run' };
}
