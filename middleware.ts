import { DEAD_URLS } from "./src/lib/dead-urls.js";
import { WEB3_HUBS, isWeb3Slug, web3HubForSlug } from "./src/lib/web3-links.js";
import { isCrawler, renderArticleHtml, type CrawlerArticle, type CrawlerAuthor } from "./src/lib/crawler-html.js";
import { SITE_URL, articleCanonicalUrl } from "./src/lib/site-url.js";
import { renderEventLocationHtml, renderGlobalEventHtml, renderHackathonHtml } from "./src/lib/crawler-event-html.js";


/**
 * SEO cleanup middleware.
 *
 * Google crawled ~1,400 URLs emitted by unresolved AI internal-link
 * placeholders (`[INTERNAL:slug]`, `[DOWNLOAD:...]`) and by article slugs that
 * never existed or were never published. Because this is a SPA, each returned
 * HTTP 200 with the app shell, so Search Console logged them as "Soft 404" or
 * "Crawled - currently not indexed".
 *
 * This middleware returns a hard `410 Gone` for:
 *   1. Any path containing a bracketed placeholder segment.
 *   2. Any path in the audited dead-URL snapshot, re-verified live against the
 *      database first so a URL published since the audit still resolves.
 *
 * Everything else passes straight through untouched.
 */

export const config = {
  runtime: "nodejs",
  matcher: [
    "/((?!_next|assets|favicon|robots.txt|ads.txt|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|txt|xml|json|woff2?)$).*)",
  ],
};

const SUPABASE_URL = "https://tadcyglvsjycpgsjkywj.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhZGN5Z2x2c2p5Y3Bnc2preXdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYxODM5MjcsImV4cCI6MjA3MTc1OTkyN30.iWxyE6ZuhknVbggP5Q7_jdj5-6C14RMOeLvcZ5erpSU";

const DEAD = new Set(DEAD_URLS);
const RETIRED_SOCIAL_DOWNLOADER_PATHS = new Set([
  "/tools/instagram-video-downloader",
  "/tools/youtube-shorts-downloader",
]);

// Matches `[INTERNAL:foo]`, `[DOWNLOAD:foo]`, `[internal-link-placeholder]`,
// and their percent-encoded forms.
const PLACEHOLDER_RE = /\[[^\]]*\]|%5B[^%]*%5D/i;

function gone(reason: string) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
      `<meta name="robots" content="noindex,nofollow">` +
      `<title>410 Gone</title></head><body>` +
      `<h1>410 Gone</h1><p>This page no longer exists and will not return.</p>` +
      `</body></html>`,
    {
      status: 410,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "public, max-age=3600",
        "X-Gone-Reason": reason,
      },
    }
  );
}

async function existsInDb(pathname: string): Promise<boolean> {
  const segments = pathname.split("/").filter(Boolean);
  const slug = segments[segments.length - 1];
  if (!slug) return false;

  const head = segments[0];
  const isStory = head === "amp-story" || head === "webstories";
  const table = isStory ? "web_stories" : "articles";
  const filter = isStory ? "status=eq.published" : "published=is.true";
  const url =
    `${SUPABASE_URL}/rest/v1/${table}?select=slug&${filter}` +
    `&slug=eq.${encodeURIComponent(slug)}&limit=1`;

  try {
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    });
    if (!res.ok) return true; // fail open — never 410 on an API hiccup
    const rows = (await res.json()) as unknown[];
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return true; // fail open
  }
}

type ArticleLookup =
  | { state: "missing" }
  | { state: "unknown" }
  | { state: "found"; canonicalPath: string | null };

/**
 * Looks up a published article and returns its canonical section path when it
 * belongs to Web3 or UPSC, so duplicate /article/<slug> URLs are 301-merged.
 */
async function lookupArticle(slug: string): Promise<ArticleLookup> {
  const url =
    `${SUPABASE_URL}/rest/v1/articles?select=slug,categories:category_id(slug,parent:parent_id(slug))` +
    `&published=is.true&slug=eq.${encodeURIComponent(slug)}&limit=1`;
  try {
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) return { state: "unknown" };
    const rows = (await res.json()) as Array<{
      categories?: { slug?: string; parent?: { slug?: string } | null } | null;
    }>;
    if (!Array.isArray(rows) || rows.length === 0) return { state: "missing" };
    const cat = rows[0].categories;
    const parent = cat?.parent?.slug;
    if (cat?.slug && (parent === "web3forindia" || parent === "upscbriefs")) {
      return { state: "found", canonicalPath: `/${parent}/${cat.slug}/${slug}` };
    }
    return { state: "found", canonicalPath: null };
  } catch {
    return { state: "unknown" };
  }
}

const ARTICLE_RE = /^\/(?:web3forindia\/)?article\/([^/]+)\/?$/;
const WEB3_ARTICLE_RE = /^\/web3forindia\/([^/]+)\/([^/]+)\/?$/;
const UPSC_ARTICLE_RE = /^\/upscbriefs\/([^/]+)\/([^/]+)\/?$/;
const AMP_STORY_RE = /^\/amp-story\/[^/]+\/([^/]+)\/?$/;

function moved(path: string) {
  return new Response(null, {
    status: 301,
    headers: { Location: `https://www.thebulletinbriefs.in${path}`, "Cache-Control": "public, max-age=86400" },
  });
}

const ARTICLE_FIELDS =
  "slug,title,content,excerpt,author,author_id,image_url,meta_title,meta_description,canonical_url,published_at,updated_at,created_at,tags";

/** Public author details for the byline; any failure means the plain name is used. */
async function authorForCrawler(authorId: string | null | undefined): Promise<CrawlerAuthor | null> {
  if (!authorId || !/^[0-9a-f-]{36}$/i.test(authorId)) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/public_profiles?select=username,full_name,job_title,author_bio,linkedin_url` +
        `&id=eq.${authorId}&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as CrawlerAuthor[];
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  } catch {
    return null;
  }
}

/**
 * Crawlers receive a standalone article document; readers continue to receive
 * the normal app. Any failure returns undefined, which fails open to the app.
 */
async function articleForCrawler(request: Request, slug: string, sectionPath: string | null) {
  if (!isCrawler(request.headers?.get?.("user-agent"))) return undefined;
  try {
    const rowsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/articles?select=${ARTICLE_FIELDS}` +
        `&published=is.true&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } },
    );
    if (!rowsRes.ok) return undefined;
    const rows = (await rowsRes.json()) as Array<
      CrawlerArticle & { canonical_url?: string | null; author_id?: string | null }
    >;
    const article = Array.isArray(rows) ? rows[0] : undefined;
    if (!article || article.slug !== slug) return undefined;
    const canonical = sectionPath
      ? `${SITE_URL}${sectionPath}`
      : articleCanonicalUrl(slug, article.canonical_url);
    const html = renderArticleHtml(article, canonical, await authorForCrawler(article.author_id));
    if (!html) return undefined;
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
        Vary: "User-Agent",
        "X-Article-Prerender": "1",
      },
    });
  } catch {
    return undefined;
  }
}

const EVENT_RE = /^\/events\/([a-z0-9][a-z0-9-]*)\/?$/;
const HACKATHON_RE = /^\/hackathons\/([a-z0-9][a-z0-9-]*)\/?$/;

async function publicRows<T>(query: string): Promise<T[] | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) ? (rows as T[]) : null;
}

function crawlerPage(html: string | null) {
  if (!html) return undefined;
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      Vary: "User-Agent",
      "X-Event-Prerender": "1",
    },
  });
}

/**
 * Crawlers receive a standalone event or hackathon page (own title, canonical
 * and Event markup) instead of the shared app shell. Only published, verified
 * rows are rendered; an unknown slug (a country hub, a removed event) or any
 * failure returns undefined, which fails open to the app.
 */
async function listingForCrawler(request: Request, kind: "event" | "hackathon", slug: string) {
  if (!isCrawler(request.headers?.get?.("user-agent"))) return undefined;
  try {
    const table = kind === "event" ? "global_events" : "hackathons";
    const rows = await publicRows<any>(
      `${table}?select=*&status=eq.published&is_verified=is.true&slug=eq.${encodeURIComponent(slug)}&limit=1`,
    );
    const row = rows?.[0];
    if (!row || row.slug !== slug) return undefined;
    if (kind === "hackathon") return crawlerPage(renderHackathonHtml(row));

    const [cities, countries] = await Promise.all([
      row.city_id && /^[0-9a-f-]{36}$/i.test(row.city_id)
        ? publicRows<{ city_name?: string }>(`event_cities?select=city_name&id=eq.${row.city_id}&limit=1`).catch(() => null)
        : null,
      row.country_code && /^[A-Z]{2}$/.test(row.country_code)
        ? publicRows<{ name?: string }>(`event_countries?select=name&iso_code=eq.${row.country_code}&limit=1`).catch(() => null)
        : null,
    ]);
    return crawlerPage(
      renderGlobalEventHtml(row, { cityName: cities?.[0]?.city_name, countryName: countries?.[0]?.name }),
    );
  } catch {
    return undefined;
  }
}

const EVENT_CITY_RE = /^\/events\/([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)\/?$/;

type CountryRow = { iso_code: string; name: string; slug: string };

/** The active country a slug names, null when there is none, undefined when the lookup failed. */
async function activeEventCountry(slug: string): Promise<CountryRow | null | undefined> {
  try {
    const rows = await publicRows<CountryRow>(
      `event_countries?select=iso_code,name,slug&slug=eq.${encodeURIComponent(slug)}&is_active=is.true&limit=1`,
    );
    if (!rows) return undefined;
    const row = rows[0];
    return row && row.slug === slug && row.name && /^[A-Z]{2}$/.test(row.iso_code || "") ? row : null;
  } catch {
    return undefined;
  }
}

/**
 * Crawlers receive a country or city event page with its own title and
 * canonical. An unknown city or any failed lookup returns undefined, which
 * fails open to the app.
 */
async function eventLocationForCrawler(country: CountryRow, citySlug?: string) {
  try {
    let city: { id: string; city_name: string; city_slug: string } | null = null;
    if (citySlug) {
      const cities = await publicRows<{ id: string; city_name: string; city_slug: string }>(
        `event_cities?select=id,city_name,city_slug&country_code=eq.${country.iso_code}` +
          `&city_slug=eq.${encodeURIComponent(citySlug)}&is_active=is.true&limit=1`,
      );
      city = cities?.[0] ?? null;
      if (!city || city.city_slug !== citySlug || !/^[0-9a-f-]{36}$/i.test(city.id || "")) return undefined;
    }
    const events = await publicRows<any>(
      `global_events?select=slug,title,starts_at,ends_at,organizer_name&status=eq.published&is_verified=is.true` +
        `&country_code=eq.${country.iso_code}${city ? `&city_id=eq.${city.id}` : ""}` +
        `&order=starts_at.asc.nullslast&limit=200`,
    );
    if (!events) return undefined;
    return crawlerPage(renderEventLocationHtml({ country, city, events }));
  } catch {
    return undefined;
  }
}

export default async function middleware(request: Request) {
  const { pathname } = new URL(request.url);
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    /* keep raw path */
  }

  const normalizedPath = decoded.replace(/\/+$/, "").toLowerCase() || "/";

  // Retired downloader URLs return 410 before the SPA shell (and its ad tags) can load.
  if (RETIRED_SOCIAL_DOWNLOADER_PATHS.has(normalizedPath)) {
    return gone("retired-social-downloader");
  }

  // The former downloader-only hub has no remaining tools; preserve old links to the tools hub.
  if (normalizedPath === "/tools/video-tools") {
    return moved("/tools");
  }

  // 1. Placeholder URLs are dead by construction — no DB lookup needed.
  if (PLACEHOLDER_RE.test(pathname) || PLACEHOLDER_RE.test(decoded)) {
    return gone("placeholder");
  }

  // 2. Every article URL is verified live: missing → 410, sub-brand → 301.
  const m = decoded.match(ARTICLE_RE);
  if (m) {
    const slug = m[1];
    // Real slugs are lowercase-kebab; spaces/uppercase come from AI headings.
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return gone("invalid-slug");
    const found = await lookupArticle(slug);
    if (found.state === "missing") {
      // Missing Web3 guides keep their link value inside the Web3 section.
      if (decoded.startsWith("/web3forindia/") || isWeb3Slug(slug)) return moved(web3HubForSlug(slug));
      return gone("article-missing");
    }
    if (found.state === "found" && found.canonicalPath && found.canonicalPath !== decoded) {
      return new Response(null, {
        status: 301,
        headers: {
          Location: `https://www.thebulletinbriefs.in${found.canonicalPath}`,
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
    if (found.state === "found") return articleForCrawler(request, slug, found.canonicalPath);
    return undefined;
  }

  // 2a. Verify every UPSC article path against the published article record.
  const upscArticle = decoded.match(UPSC_ARTICLE_RE);
  if (upscArticle) {
    const slug = upscArticle[2];
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) return gone("invalid-upsc-slug");
    const found = await lookupArticle(slug);
    if (found.state === "missing") return gone("upsc-article-missing");
    if (found.state === "unknown") return undefined;

    const canonicalPath = found.canonicalPath || `/article/${slug}`;
    if (canonicalPath !== decoded) return moved(canonicalPath);
    return articleForCrawler(request, slug, found.canonicalPath);
  }

  // 2b. /web3forindia/<hub>/<slug> that no longer exists -> its hub.
  const w = decoded.match(WEB3_ARTICLE_RE);
  if (w && (WEB3_HUBS as readonly string[]).includes(w[1]) && /^[a-z0-9][a-z0-9-]*$/.test(w[2])) {
    const found = await lookupArticle(w[2]);
    if (found.state === "missing") return moved(`/web3forindia/${w[1]}`);
    if (found.state === "found") return articleForCrawler(request, w[2], found.canonicalPath);
    return undefined;
  }

  // 2d. Event and hackathon detail pages: crawlers get the page's own head and markup.
  const eventPage = decoded.match(EVENT_RE);
  if (eventPage) {
    if (!isCrawler(request.headers?.get?.("user-agent"))) return undefined;
    // A country slug resolves before an event slug, as it does in the app.
    const [country, listing] = await Promise.all([
      activeEventCountry(eventPage[1]),
      listingForCrawler(request, "event", eventPage[1]),
    ]);
    return country ? eventLocationForCrawler(country) : listing;
  }
  const cityPage = decoded.match(EVENT_CITY_RE);
  if (cityPage && cityPage[1] !== "topic") {
    if (!isCrawler(request.headers?.get?.("user-agent"))) return undefined;
    const country = await activeEventCountry(cityPage[1]);
    return country ? eventLocationForCrawler(country, cityPage[2]) : undefined;
  }
  const hackathonPage = decoded.match(HACKATHON_RE);
  if (hackathonPage) return listingForCrawler(request, "hackathon", hackathonPage[1]);

  // 2c. A missing AMP story must not fall through to the SPA's 200 response.
  const ampStory = decoded.match(AMP_STORY_RE);
  if (ampStory && !(await existsInDb(decoded))) return gone("amp-story-missing");

  // 3. Other audited dead URLs — verify live before killing them.
  if (DEAD.has(decoded) || DEAD.has(pathname)) {
    const alive = await existsInDb(decoded);
    if (!alive) return gone("audited-dead");
  }

  return undefined;
}
