/**
 * Web Story review for @thebulletinbriefsbot.
 *
 * A story is built for free from a published article (no AI, no generated images; see
 * _shared/web_story_slides.ts), saved as a draft, and sent as a card. It goes live only when an
 * admin taps Publish. Articles that are not worth a story get no card.
 */
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { escapeHtml } from '../_shared/tg.ts';
import { adminTelegramIds } from '../_shared/connector_keys.ts';
import { createStoryFromArticle, storyIssue, type StorySlide } from '../_shared/web_story_slides.ts';

const SITE_URL = 'https://www.thebulletinbriefs.in';

type Send = (chatId: number | string, text: string, extra?: Record<string, unknown>) => Promise<any>;
type Tg = (method: string, body: Record<string, unknown>) => Promise<any>;

export const STORY_HELP = [
  '📱 <b>Web Stories</b> (free — built from the article, no AI)',
  'A review card arrives after you publish an explainer or exam article that is worth a story.',
  '/story — card for the newest published explainer or exam article without a story',
  '/story &lt;article slug or link&gt; — card for one published article',
].join('\n');

export const isStoryCallback = (data: unknown) => /^ws(pub|del):/.test(String(data ?? ''));

const SLIDE_NAME: Record<StorySlide['slideType'], string> = { cover: 'Cover', content: 'Section', summary: 'Summary', cta: 'Read more' };

export function storyCard(story: { title: string; slides: StorySlide[] }, articleSlug: string): string {
  const lines = story.slides.map((s, i) => {
    const detail = s.slideType === 'cover' || s.slideType === 'cta' ? '' : ` — <i>${escapeHtml(String(s.subtext ?? '').slice(0, 110))}${String(s.subtext ?? '').length > 110 ? '…' : ''}</i>`;
    return `${i + 1}. <b>${escapeHtml(s.label ?? SLIDE_NAME[s.slideType])}</b>: ${escapeHtml(s.text)}${detail}`;
  });
  return [
    '📱 <b>Web Story ready for review</b>',
    `📝 <b>${escapeHtml(story.title)}</b>`,
    `🔗 From: ${SITE_URL}/article/${escapeHtml(articleSlug)}`,
    `🖼 ${story.slides.length} slides · text and pictures from the article · no AI used`,
    '',
    ...lines,
    '',
    'Status: 🟡 Draft — not public yet.',
  ].join('\n').slice(0, 3900);
}

/**
 * Builds the draft and sends its card. Returns the reason when no card was sent.
 * `quiet` keeps the chat silent for articles that are not worth a story.
 */
export async function proposeStory(supabase: SupabaseClient, send: Send, chatId: number | string, articleId: string, quiet = false): Promise<string | null> {
  const result = await createStoryFromArticle(supabase, articleId, { siteUrl: SITE_URL });
  if (result.skipped) {
    if (!quiet) await send(chatId, `ℹ️ No Web Story for this article because ${escapeHtml(result.skipped)}.`);
    return result.skipped;
  }
  const { story, article } = result;
  await send(chatId, storyCard(story, article.slug), {
    reply_markup: {
      inline_keyboard: [
        [{ text: '✅ Publish story', callback_data: `wspub:${story.id}` }, { text: '🗑 Discard', callback_data: `wsdel:${story.id}` }],
        [{ text: '👁 Preview (admin sign-in)', url: `${SITE_URL}/admin/web-stories/preview/${story.slug}` }],
      ],
    },
  });
  return null;
}

/** Newest published explainer or exam article that has no story yet and is worth one. */
async function nextCandidate(supabase: SupabaseClient): Promise<string | null> {
  const [{ data: xp }, { data: ex }] = await Promise.all([
    supabase.from('explainer_cluster_queries').select('article_id').eq('status', 'published').not('article_id', 'is', null).order('published_at', { ascending: false }).limit(15),
    supabase.from('exam_cluster_queries').select('article_id').eq('status', 'published').not('article_id', 'is', null).order('published_at', { ascending: false }).limit(15),
  ]);
  const ids = [...(xp ?? []), ...(ex ?? [])].map((r: any) => String(r.article_id));
  if (!ids.length) return null;
  const [{ data: taken }, { data: arts }] = await Promise.all([
    supabase.from('web_stories').select('source_article_id').in('source_article_id', ids),
    supabase.from('articles').select('id, title, slug, content, excerpt, meta_description, image_url, published_at').in('id', ids).eq('published', true).order('published_at', { ascending: false }),
  ]);
  const has = new Set((taken ?? []).map((t: any) => String(t.source_article_id)));
  return (arts ?? []).find((a: any) => !has.has(String(a.id)) && !storyIssue(a))?.id ?? null;
}

/** On demand (`/story`) or from a scheduled trigger: one card for the best open candidate. */
export async function storyPulse(supabase: SupabaseClient, send: Send, chatId?: number | string): Promise<Record<string, unknown>> {
  const to = chatId ?? (await adminTelegramIds())[0];
  if (!to) return { ok: false, skipped: 'no admins configured' };
  const id = await nextCandidate(supabase);
  if (!id) {
    if (chatId) await send(chatId, 'ℹ️ No published explainer or exam article is waiting for a Web Story.');
    return { ok: true, skipped: 'no candidate' };
  }
  const skipped = await proposeStory(supabase, send, to, id, !chatId);
  return skipped ? { ok: true, skipped } : { ok: true, proposed: id };
}

export async function handleStoryCommand(supabase: SupabaseClient, chatId: number | string, arg: string, send: Send) {
  const ref = arg.trim();
  if (!ref) return storyPulse(supabase, send, chatId);
  const slug = ref.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop() ?? '';
  const { data: art } = await supabase.from('articles').select('id').eq('slug', slug).eq('published', true).maybeSingle();
  if (!art) return send(chatId, 'No published article with that slug or link.');
  return proposeStory(supabase, send, chatId, art.id);
}

export async function handleStoryButton(supabase: SupabaseClient, cq: any, send: Send, tg: Tg) {
  const [action, id] = String(cq.data ?? '').split(':');
  const answer = (text: string, alert = false) => tg('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert: alert });
  if (!(await adminTelegramIds()).includes(String(cq.from?.id))) return answer('You are not allowed to do this.', true);
  const chatId = cq.message?.chat?.id;
  const edit = (text: string) => cq.message?.message_id && tg('editMessageText', { chat_id: chatId, message_id: cq.message.message_id, text, parse_mode: 'HTML', disable_web_page_preview: true });

  if (action === 'wsdel') {
    const { data: rows } = await supabase.from('web_stories').delete().eq('id', id).eq('status', 'draft').select('title');
    if (!rows?.length) return answer('Already handled.');
    await answer('Discarded');
    return edit(`🗑 <b>Story discarded</b> — ${escapeHtml(rows[0].title)}`);
  }
  if (action === 'wspub') {
    const now = new Date().toISOString();
    const { data: rows, error } = await supabase.from('web_stories').update({ status: 'published', published_at: now })
      .eq('id', id).eq('status', 'draft').select('id, title, slug, category');
    if (error || !rows?.length) return answer('Already handled or no longer exists.', true);
    const { error: ie } = await supabase.functions.invoke('google-index-now', { body: { storyId: id, pageType: 'webstory', action: 'update' } });
    await answer('Story published ✅');
    return edit(`✅ <b>Web Story published</b> — ${escapeHtml(rows[0].title)}\n🔗 ${SITE_URL}/amp-story/${escapeHtml(String(rows[0].category).toLowerCase())}/${escapeHtml(rows[0].slug)}\n${ie ? '⚠️ Index request failed; the stories sitemap will pick it up.' : '📡 Sent to Google for indexing.'}`);
  }
  return answer('Unknown action.');
}
