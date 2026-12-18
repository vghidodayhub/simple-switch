/**
 * Web Story builder with no AI and no image generation.
 *
 * Slides are cut from the article itself: every word on a slide is copied from the published
 * article (clipped at a sentence or word boundary), and every image is the article's own.
 * A story is only worth making when the article has a featured image and enough structure
 * for at least STORY_MIN_BODY_SLIDES slides between the cover and the closing slide.
 */
export const STORY_MIN_BODY_SLIDES = 3;
export const STORY_MAX_BODY_SLIDES = 5;
const TITLE_MAX = 70;
const HEADLINE_MAX = 90;
const SUBTEXT_WORDS = 34;

export interface StorySlide {
  image: string;
  text: string;
  subtext?: string;
  label?: string;
  slideType: 'cover' | 'content' | 'summary' | 'cta';
  ctaText?: string;
  ctaUrl?: string;
}

export interface StoryArticle {
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  meta_description?: string | null;
  image_url?: string | null;
}

export interface BuiltStory {
  title: string;
  description: string;
  slides: StorySlide[];
  bodySlides: number;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };

export function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#?\w+);/g, (m, e: string) => ENTITIES[e] ?? (e.startsWith('#') && Number(e.slice(1)) ? String.fromCodePoint(Number(e.slice(1))) : m))
    .replace(/\s+/g, ' ')
    .trim();
}

const words = (s: string) => s.split(' ').filter(Boolean);

/** Cuts at a word boundary and marks the cut, so a slide never ends mid-word. */
export function clipChars(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).replace(/[\s,;:–—-]+$/, '')}…`;
}

/** Whole sentences up to the word limit; a single over-long sentence is cut at a word boundary. */
export function clipSentences(text: string, maxWords = SUBTEXT_WORDS): string {
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
  let out = '';
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (words(next).length > maxWords) break;
    out = next;
    if (words(out).length >= 14) break;
  }
  if (out) return out;
  const first = words(sentences[0] ?? text);
  return first.length > maxWords ? `${first.slice(0, maxWords).join(' ').replace(/[\s,;:–—-]+$/, '')}…` : first.join(' ');
}

const SKIP_HEADING = /frequently asked|faq|key terms|glossary|related|also read|check your|practice question|sources?$|references|disclaimer|conclusion/i;

function inlineImages(html: string): string[] {
  return [...html.matchAll(/<img\b[^>]*\bsrc="(https:\/\/[^"]+)"/gi)].map((m) => m[1]);
}

function sectionSlides(body: string): Array<{ text: string; subtext: string }> {
  const out: Array<{ text: string; subtext: string }> = [];
  const parts = body.split(/<h2\b[^>]*>/i).slice(1);
  for (const part of parts) {
    const end = part.search(/<\/h2>/i);
    if (end < 0) continue;
    const heading = plainText(part.slice(0, end));
    if (!heading || SKIP_HEADING.test(heading)) continue;
    const rest = part.slice(end);
    const para = [...rest.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => plainText(m[1])).find((t) => words(t).length >= 8);
    const items = [...rest.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => plainText(m[1])).filter(Boolean).slice(0, 3);
    const subtext = para ? clipSentences(para) : items.map((i) => clipChars(i, 70)).join(' • ');
    if (!subtext) continue;
    out.push({ text: clipChars(heading, HEADLINE_MAX), subtext });
  }
  return out;
}

function factsSubtext(html: string): string {
  const table = html.match(/<table\b[^>]*class="[^"]*geo-facts[^"]*"[^>]*>([\s\S]*?)<\/table>/i)?.[1] ?? '';
  const tbody = table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
  const rows = [...tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map((r) => [...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => plainText(c[1])).filter(Boolean))
    .filter((cells) => cells.length >= 2)
    .slice(0, 3);
  return rows.map(([a, b]) => `${clipChars(a, 32)}: ${clipChars(b, 60)}`).join(' • ');
}

/** Why this article should not get a story, or null when it is worth one. */
export function storyIssue(article: StoryArticle): string | null {
  if (!article.image_url || !/^https:\/\//.test(article.image_url)) return 'it has no featured image';
  const { bodySlides } = buildStory(article, '');
  if (bodySlides < STORY_MIN_BODY_SLIDES) return `it only has enough material for ${bodySlides} slide${bodySlides === 1 ? '' : 's'} (needs ${STORY_MIN_BODY_SLIDES})`;
  return null;
}

export function buildStory(article: StoryArticle, siteUrl: string): BuiltStory {
  // Diagrams, code, hidden answers and practice boxes never become slide text.
  const html = String(article.content ?? '')
    .replace(/<(pre|script|style|details)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<div class="upsc-prelims-practice">[\s\S]*$/i, ' ');
  const cover = article.image_url ?? '';
  const pictures = [cover, ...inlineImages(html).filter((u) => u !== cover)];
  const body: StorySlide[] = [];

  const quick = html.match(/<div\b[^>]*class="[^"]*geo-quick-answer[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
  if (quick && plainText(quick)) body.push({ image: cover, label: 'In short', text: 'The short answer', subtext: clipSentences(plainText(quick)), slideType: 'summary' });

  const facts = factsSubtext(html);
  const room = STORY_MAX_BODY_SLIDES - body.length - (facts ? 1 : 0);
  const withoutBoxes = html.replace(/<div\b[^>]*class="[^"]*geo-quick-answer[^"]*"[^>]*>[\s\S]*?<\/div>/i, ' ').replace(/<table\b[\s\S]*?<\/table>/gi, ' ');
  for (const s of sectionSlides(withoutBoxes).slice(0, room)) body.push({ image: cover, ...s, slideType: 'content' });
  if (facts) body.push({ image: cover, label: 'Key facts', text: 'Key facts at a glance', subtext: facts, slideType: 'summary' });

  // The article's own inline pictures are spread over the body slides; the cover fills the rest.
  body.forEach((s, i) => { s.image = pictures[(i + 1) % pictures.length] || cover; });

  const title = clipChars(plainText(article.title), TITLE_MAX);
  const blurb = plainText(article.excerpt || article.meta_description || '');
  const slides: StorySlide[] = [
    { image: cover, text: title, subtext: blurb ? clipSentences(blurb, 26) : undefined, slideType: 'cover' },
    ...body,
    { image: cover, text: 'Read the full story', subtext: title, slideType: 'cta', ctaText: 'Read full article', ctaUrl: `${siteUrl}/article/${article.slug}` },
  ];
  return { title, description: clipChars(blurb || title, 160), slides, bodySlides: body.length };
}

export function storySlug(title: string): string {
  return title.toLowerCase().replace(/['’‘`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

type Db = any; // SupabaseClient (service role); kept loose so the pure part needs no imports

export interface DraftResult { skipped?: string; story?: any; built?: BuiltStory; article?: any }

/**
 * Builds the story for a published article and saves it. A draft that already exists for the
 * article is rebuilt in place; a published one is left alone.
 */
export async function createStoryFromArticle(db: Db, articleId: string, opts: { siteUrl: string; publish?: boolean; userId?: string | null }): Promise<DraftResult> {
  const { data: article, error } = await db.from('articles')
    .select('id, title, slug, content, excerpt, meta_description, image_url, published, categories(name, slug)')
    .eq('id', articleId).maybeSingle();
  if (error) throw error;
  if (!article) return { skipped: 'the article was not found' };
  if (!article.published) return { skipped: 'the article is not published yet' };
  const issue = storyIssue(article);
  if (issue) return { skipped: issue };

  const built = buildStory(article, opts.siteUrl);
  const now = new Date().toISOString();
  const fields = {
    title: built.title,
    description: built.description,
    category: article.categories?.slug || 'news',
    slides: built.slides,
    featured_image: article.image_url,
    status: opts.publish ? 'published' : 'draft',
    published_at: opts.publish ? now : null,
    auto_generated: true,
    generation_source: 'article',
    source_article_id: article.id,
  };

  const { data: existing } = await db.from('web_stories').select('id, status').eq('source_article_id', article.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (existing?.status === 'published') return { skipped: 'it already has a published Web Story' };
  if (existing) {
    const { data: story, error: ue } = await db.from('web_stories').update(fields).eq('id', existing.id).eq('status', 'draft').select().single();
    if (ue) throw ue;
    return { story, built, article };
  }

  const base = storySlug(built.title) || `story-${Date.now()}`;
  let slug = base;
  for (let n = 1; n < 50; n++) {
    const { data: clash } = await db.from('web_stories').select('id').eq('slug', slug).maybeSingle();
    if (!clash) break;
    slug = `${base}-${n}`;
  }
  const { data: story, error: ie } = await db.from('web_stories').insert({ ...fields, slug, user_id: opts.userId ?? null }).select().single();
  if (ie) throw ie;
  return { story, built, article };
}
