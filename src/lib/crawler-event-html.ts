import type { GlobalEvent } from "@/types/global-events";
import type { Hackathon } from "@/types/hackathons";
import { escapeHtml } from "./crawler-html.js";
import { buildGlobalEventJsonLd, canPubliclyReadGlobalEvent, type GlobalEventSchemaLocation } from "./global-events.js";
import { buildHackathonEventJsonLd } from "./hackathon-schema.js";
import { DEFAULT_SHARE_IMAGE, SITE_URL } from "./site-url.js";
import { eventSchemaUrl } from "./event-schema-values.js";

/**
 * First-response HTML for crawlers on event and hackathon detail pages, so
 * each page carries its own title, canonical and Event markup instead of the
 * shared app shell. Titles and descriptions match the ones the app sets.
 */

type ListingPage = {
  title: string;
  ogTitle: string;
  description: string;
  canonicalUrl: string;
  image: string | null;
  jsonLd: unknown;
  heading: string;
  facts: Array<[string, string | null | undefined]>;
  text: Array<string | null | undefined>;
  officialUrl: string | null;
  backPath: string;
  backLabel: string;
};

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function day(value: string | null | undefined): string | null {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
}

function renderListingPage(page: ListingPage): string {
  const image = page.image || DEFAULT_SHARE_IMAGE;
  const head = [
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
    `<link rel="canonical" href="${escapeHtml(page.canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(page.ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${escapeHtml(page.canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(page.ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    ...(page.jsonLd
      ? [`<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, "\\u003c")}</script>`]
      : []),
  ];
  const facts = page.facts
    .filter(([, value]) => value && value.trim())
    .map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(oneLine(value as string))}</dd>`)
    .join("");
  const text = page.text
    .filter((block): block is string => !!block && !!block.trim())
    .flatMap((block) => block.split(/\n+/))
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
  const body =
    `<main><article><h1>${escapeHtml(page.heading)}</h1>` +
    (facts ? `<dl>${facts}</dl>` : "") +
    text +
    (page.officialUrl
      ? `<p><a href="${escapeHtml(page.officialUrl)}" rel="nofollow noopener">Official event page</a></p>`
      : "") +
    `<p><a href="${SITE_URL}${page.backPath}">${escapeHtml(page.backLabel)}</a></p>` +
    `</article></main>`;
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8" />` +
    `<meta name="viewport" content="width=device-width, initial-scale=1" />` +
    `<title>${escapeHtml(page.title)}</title>${head.join("")}` +
    `</head><body><div id="root">${body}</div></body></html>`
  );
}

export function renderGlobalEventHtml(
  event: GlobalEvent,
  names: GlobalEventSchemaLocation = {},
  now: number = Date.now(),
): string | null {
  if (!event?.slug || !event.title || !canPubliclyReadGlobalEvent(event)) return null;
  const canonicalUrl = `${SITE_URL}/events/${encodeURIComponent(event.slug)}`;
  const description = oneLine(
    event.summary || event.full_description || `Verified event listing for ${event.title}.`,
  ).slice(0, 160);
  const place = event.format === "online"
    ? "Online"
    : [event.venue_name, names.cityName, names.countryName || event.country_code].filter(Boolean).join(", ");
  const price = event.price_amount === null || !Number.isFinite(event.price_amount)
    ? null
    : event.price_amount <= 0
      ? "Free"
      : [String(event.price_amount), event.currency_code].filter(Boolean).join(" ");
  return renderListingPage({
    title: `${event.title} | Global Student & Tech Events | TheBulletinBriefs`,
    ogTitle: `${event.title} | TheBulletinBriefs`,
    description,
    canonicalUrl,
    image: null,
    jsonLd: buildGlobalEventJsonLd(event, canonicalUrl, names, now),
    heading: event.title,
    facts: [
      ["Organized by", event.organizer_name],
      ["Starts", day(event.starts_at)],
      ["Ends", day(event.ends_at)],
      ["Register by", day(event.registration_deadline)],
      ["Location", place],
      ["Cost", price],
      ["Eligibility", event.eligibility],
      ["Status", event.lifecycle_status === "scheduled" ? null : event.lifecycle_status.replace(/_/g, " ")],
    ],
    text: [event.summary, event.full_description],
    officialUrl: eventSchemaUrl(event.official_url),
    backPath: "/events",
    backLabel: "All events",
  });
}

export function renderHackathonHtml(event: Hackathon): string | null {
  if (!event?.slug || !event.title || event.status !== "published" || event.is_verified !== true) return null;
  const canonicalUrl = `${SITE_URL}/hackathons/${encodeURIComponent(event.slug)}`;
  const image = /^https:\/\//.test(event.image_url || "") ? event.image_url : null;
  const title = event.seo_title || `${event.title} | Hackathon Radar`;
  const description = oneLine(
    event.seo_description || event.short_description || event.tagline ||
      `Dates, eligibility and official registration for ${event.title}.`,
  ).slice(0, 300);
  const fee = event.is_free_entry === true || event.entry_fee_inr === 0
    ? "Free"
    : event.entry_fee_inr !== null && event.entry_fee_inr > 0 ? `${event.entry_fee_inr} INR` : null;
  return renderListingPage({
    title,
    ogTitle: title,
    description,
    canonicalUrl,
    image,
    jsonLd: buildHackathonEventJsonLd(event, image, canonicalUrl),
    heading: event.title,
    facts: [
      ["Organized by", event.organizer_name],
      ["Starts", day(event.event_start_date)],
      ["Ends", day(event.event_end_date)],
      ["Register by", day(event.registration_deadline)],
      ["Location", event.mode === "online" ? "Online" : [event.venue_name, event.city, event.state].filter(Boolean).join(", ")],
      ["Entry fee", fee],
      ["Prizes", event.prize_description],
      ["Eligibility", event.eligibility_details],
    ],
    text: [event.short_description, event.editorial_intro, event.full_description],
    officialUrl: eventSchemaUrl(event.official_url),
    backPath: "/hackathons",
    backLabel: "All hackathons",
  });
}
