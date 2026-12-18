import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { buildStory, clipChars, clipSentences, plainText, storyIssue } from '../_shared/web_story_slides.ts';
import { isStoryCallback, storyCard } from './web_story_agent.ts';

const CONTENT = [
  '<div class="geo-quick-answer"><p>Hawk-Eye tracks the ball with several synchronised cameras. It then predicts the path to the stumps. A margin of error gives Umpire&#39;s Call.</p></div>',
  '<h2>How do cameras track a cricket ball?</h2><p>Short.</p><p>The tracking pipeline begins with calibration of every camera against fixed ground markers. More detail follows here.</p>',
  '<pre class="mermaid">flowchart TD\nA["SECRET DIAGRAM LABEL"] --> B["3D position"]</pre>',
  '<h2>How does triangulation map the ball?</h2><p>A single camera records only a two-dimensional projection, so depth needs a second line of sight.</p>',
  '<table class="geo-facts"><thead><tr><th>Stage</th><th>What happens</th></tr></thead><tbody><tr><td>Track</td><td>Cameras isolate the ball</td></tr><tr><td>Fit</td><td>A curve is fitted</td></tr></tbody></table>',
  '<h2>Key terms</h2><ul><li>Triangulation: finding a point from two rays</li></ul>',
  '<h2>Frequently asked questions</h2><h3>Is it exact?</h3><p>No, it has a published margin of error that the umpire respects.</p>',
].join('\n');
const ARTICLE = { title: 'How Hawk-Eye Works in Cricket: Tracking and Trajectory', slug: 'how-hawk-eye-works', content: CONTENT, excerpt: 'How ball tracking works.', image_url: 'https://cdn.example.com/hawk.jpg' };
const SITE = 'https://www.thebulletinbriefs.in';

Deno.test('story: cover, body slides from the article, then a closing slide linking to it', () => {
  const s = buildStory(ARTICLE, SITE);
  assertEquals(s.slides.map((x) => x.slideType), ['cover', 'summary', 'content', 'content', 'summary', 'cta']);
  assertEquals(s.slides[0].text, ARTICLE.title);
  assertEquals(s.slides[1].subtext, "Hawk-Eye tracks the ball with several synchronised cameras. It then predicts the path to the stumps.");
  assertEquals(s.slides[2].text, 'How do cameras track a cricket ball?');
  assertEquals(s.slides[2].subtext, 'The tracking pipeline begins with calibration of every camera against fixed ground markers. More detail follows here.');
  assertEquals(s.slides[4].subtext, 'Track: Cameras isolate the ball • Fit: A curve is fitted');
  assertEquals(s.slides[5].ctaUrl, `${SITE}/article/how-hawk-eye-works`);
});

Deno.test('story: every slide uses the article picture, never a placeholder or generated image', () => {
  const s = buildStory(ARTICLE, SITE);
  assertEquals(s.slides.every((x) => x.image === ARTICLE.image_url), true);
});

Deno.test('story: FAQ, glossary and diagram text never become slides', () => {
  const all = JSON.stringify(buildStory(ARTICLE, SITE).slides);
  assertEquals(/Key terms|Frequently asked|SECRET DIAGRAM/.test(all), false);
});

Deno.test('story: every slide sentence is copied from the article', () => {
  const source = plainText(CONTENT);
  for (const slide of buildStory(ARTICLE, SITE).slides.filter((x) => x.slideType === 'content')) {
    assertEquals(source.includes(slide.subtext!), true);
  }
});

Deno.test('story worth: no featured image, or fewer than 3 body slides, means no story', () => {
  assertEquals(storyIssue({ ...ARTICLE, image_url: null }), 'it has no featured image');
  assertEquals(storyIssue({ ...ARTICLE, content: '<h2>Only one section here</h2><p>This single paragraph has more than eight words in it.</p>' }), 'it only has enough material for 1 slide (needs 3)');
  assertEquals(storyIssue(ARTICLE), null);
});

Deno.test('story: at most 5 body slides and a title of at most 70 characters', () => {
  const many = Array.from({ length: 9 }, (_, i) => `<h2>Question number ${i}?</h2><p>This paragraph has clearly more than eight words in it.</p>`).join('');
  const s = buildStory({ ...ARTICLE, title: 'A very long headline '.repeat(6), content: CONTENT + many }, SITE);
  assertEquals(s.bodySlides, 5);
  assertEquals(s.title.length <= 70, true);
  assertEquals(s.title.endsWith('…'), true);
});

Deno.test('story text: clipping never cuts a word in half', () => {
  assertEquals(clipChars('alpha beta gamma delta', 12), 'alpha beta…');
  assertEquals(clipSentences('one two three four five six seven eight nine ten', 4), 'one two three four…');
});

Deno.test('story card: lists every slide and only story buttons are routed to it', () => {
  const card = storyCard(buildStory(ARTICLE, SITE), ARTICLE.slug);
  assertEquals(card.includes('6 slides'), true);
  assertEquals(card.includes('6. <b>Read more</b>'), true);
  assertEquals(isStoryCallback('wspub:abc'), true);
  assertEquals(isStoryCallback('xppub:abc'), false);
});
