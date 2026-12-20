import { afterEach, describe, expect, it, vi } from "vitest";
import middleware from "../../middleware";

class TestResponse {
  status: number;
  headers: Record<string, string>;
  body: string | null;
  constructor(body: string | null, init: { status?: number; headers?: Record<string, string> } = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.headers = init.headers ?? {};
  }
}

const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const requestFor = (path: string, userAgent = GOOGLEBOT) =>
  ({
    url: `https://www.thebulletinbriefs.in${path}`,
    headers: { get: (name: string) => (name.toLowerCase() === "user-agent" ? userAgent : null) },
  }) as unknown as Request;

const event = {
  slug: "london-tech-night-162417fd",
  title: "London Tech Night <Live>",
  event_type: "other",
  summary: "An evening for founders.",
  full_description: "Meet founders.\nBring ideas.",
  organizer_name: "Business Networking London",
  official_url: "https://www.eventbrite.co.uk/e/x-1",
  country_code: "GB",
  city_id: "3f8a8265-5f3e-4f5d-842d-d03c60b5534b",
  venue_name: "Home House",
  format: "in_person",
  eligibility: null,
  timezone: "Europe/London",
  currency_code: "GBP",
  price_amount: 9.38,
  registration_deadline: null,
  starts_at: "2999-12-23T18:30:00+00:00",
  ends_at: "2999-12-23T21:30:00+00:00",
  lifecycle_status: "scheduled",
  status: "published",
  is_verified: true,
};

const hackathon = {
  slug: "campus-hack",
  title: "Campus Hack",
  seo_title: null,
  seo_description: null,
  short_description: "A reviewed student hackathon.",
  tagline: null,
  editorial_intro: null,
  full_description: "Build in 24 hours.",
  image_url: null,
  mode: "online",
  event_start_date: "2999-03-01",
  event_end_date: "2999-03-02",
  entry_fee_inr: null,
  is_free_entry: true,
  event_status: "upcoming",
  organizer_name: "Campus Club",
  organizer_url: null,
  online_url: null,
  official_url: "https://example.org/hack",
  venue_name: null,
  city: null,
  state: null,
  registration_open: true,
  registration_deadline: null,
  prize_description: null,
  eligibility_details: null,
  status: "published",
  is_verified: true,
};

/** Answers each table the middleware reads with its own rows. */
const stubTables = (tables: Record<string, unknown[]>) => {
  const fetchMock = vi.fn(async (url: string) => {
    const table = Object.keys(tables).find((name) => url.includes(`/rest/v1/${name}?`));
    return { ok: true, json: async () => (table ? tables[table] : []) };
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("Response", TestResponse);
  return fetchMock;
};

const jsonLdOf = (html: string) =>
  JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]);

afterEach(() => vi.unstubAllGlobals());

describe("crawler pages for events and hackathons", () => {
  it("gives a crawler the event's own title, canonical and Event markup with availability", async () => {
    stubTables({
      global_events: [event],
      event_cities: [{ city_name: "London" }],
      event_countries: [{ name: "United Kingdom" }],
    });
    const response = (await middleware(requestFor(`/events/${event.slug}`))) as unknown as TestResponse;
    expect(response.status).toBe(200);
    const html = response.body as string;
    expect(html).toContain("<title>London Tech Night &lt;Live&gt; | Global Student &amp; Tech Events | TheBulletinBriefs</title>");
    expect(html).toContain(`<link rel="canonical" href="https://www.thebulletinbriefs.in/events/${event.slug}" />`);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).not.toContain("<Live>");
    const schema = jsonLdOf(html);
    expect(schema["@type"]).toBe("Event");
    expect(schema.offers).toMatchObject({
      price: 9.38,
      priceCurrency: "GBP",
      availability: "https://schema.org/InStock",
    });
    expect(schema.location.address).toMatchObject({ addressLocality: "London", addressCountry: "United Kingdom" });
  });

  it("only asks the database for published, verified events", async () => {
    const fetchMock = stubTables({ global_events: [event] });
    await middleware(requestFor(`/events/${event.slug}`));
    const eventCall = fetchMock.mock.calls.map(([url]) => url).find((url) => url.includes("/global_events?"));
    expect(eventCall).toContain("status=eq.published");
    expect(eventCall).toContain("is_verified=is.true");
  });

  it("never renders a row that is not published and verified", async () => {
    stubTables({ global_events: [{ ...event, status: "pending" }] });
    expect(await middleware(requestFor(`/events/${event.slug}`))).toBeUndefined();
    stubTables({ hackathons: [{ ...hackathon, is_verified: false }] });
    expect(await middleware(requestFor(`/hackathons/${hackathon.slug}`))).toBeUndefined();
  });

  it("gives a crawler a country page with its own title, canonical and upcoming events", async () => {
    stubTables({
      event_countries: [{ iso_code: "GB", name: "United Kingdom", slug: "united-kingdom" }],
      global_events: [event, { ...event, slug: "old-night", title: "Old Night", starts_at: "2001-01-01T00:00:00Z", ends_at: "2001-01-01T02:00:00Z" }],
    });
    const response = (await middleware(requestFor("/events/united-kingdom"))) as unknown as TestResponse;
    expect(response.status).toBe(200);
    const html = response.body as string;
    expect(html).toContain("<title>Upcoming Student &amp; Tech Events in United Kingdom | TheBulletinBriefs</title>");
    expect(html).toContain('<link rel="canonical" href="https://www.thebulletinbriefs.in/events/united-kingdom" />');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain(`href="https://www.thebulletinbriefs.in/events/${event.slug}"`);
    expect(html).not.toContain("old-night");
    expect(html).not.toContain("noindex");
    expect(jsonLdOf(html)["@type"]).toBe("BreadcrumbList");
  });

  it("gives a crawler a city page whose canonical is the city URL and asks only for published, verified events", async () => {
    const fetchMock = stubTables({
      event_countries: [{ iso_code: "GB", name: "United Kingdom", slug: "united-kingdom" }],
      event_cities: [{ id: event.city_id, city_name: "London", city_slug: "london" }],
      global_events: [event],
    });
    const response = (await middleware(requestFor("/events/united-kingdom/london"))) as unknown as TestResponse;
    const html = response.body as string;
    expect(html).toContain("<title>Upcoming Events in London, United Kingdom | TheBulletinBriefs</title>");
    expect(html).toContain('<link rel="canonical" href="https://www.thebulletinbriefs.in/events/united-kingdom/london" />');
    expect(jsonLdOf(html).itemListElement).toHaveLength(3);
    const eventCall = fetchMock.mock.calls.map(([url]) => url).find((url) => url.includes("/global_events?"));
    expect(eventCall).toContain("status=eq.published");
    expect(eventCall).toContain("is_verified=is.true");
    expect(eventCall).toContain(`city_id=eq.${event.city_id}`);
  });

  it("marks a location with no upcoming event noindex", async () => {
    stubTables({
      event_countries: [{ iso_code: "GB", name: "United Kingdom", slug: "united-kingdom" }],
      global_events: [{ ...event, starts_at: "2001-01-01T00:00:00Z", ends_at: "2001-01-01T02:00:00Z" }],
    });
    const response = (await middleware(requestFor("/events/united-kingdom"))) as unknown as TestResponse;
    expect(response.body).toContain('<meta name="robots" content="noindex, follow" />');
  });

  it("leaves unknown cities, topic hubs and readers of location pages to the app", async () => {
    const fetchMock = stubTables({
      event_countries: [{ iso_code: "GB", name: "United Kingdom", slug: "united-kingdom" }],
      global_events: [event],
    });
    expect(await middleware(requestFor("/events/united-kingdom/atlantis"))).toBeUndefined();
    expect(await middleware(requestFor("/events/topic/ai"))).toBeUndefined();
    fetchMock.mockClear();
    const reader = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36";
    expect(await middleware(requestFor("/events/united-kingdom/london", reader))).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("leaves unknown slugs to the app", async () => {
    stubTables({});
    expect(await middleware(requestFor("/events/united-states"))).toBeUndefined();
    expect(await middleware(requestFor("/hackathons/not-listed"))).toBeUndefined();
  });

  it("leaves readers on the normal app without a lookup", async () => {
    const fetchMock = stubTables({ global_events: [event] });
    const reader = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36";
    expect(await middleware(requestFor(`/events/${event.slug}`, reader))).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to the app when the lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    vi.stubGlobal("Response", TestResponse);
    expect(await middleware(requestFor(`/events/${event.slug}`))).toBeUndefined();
  });

  it("gives a crawler the hackathon's own title, canonical and Event markup", async () => {
    stubTables({ hackathons: [hackathon] });
    const response = (await middleware(requestFor(`/hackathons/${hackathon.slug}`))) as unknown as TestResponse;
    const html = response.body as string;
    expect(html).toContain("<title>Campus Hack | Hackathon Radar</title>");
    expect(html).toContain('<link rel="canonical" href="https://www.thebulletinbriefs.in/hackathons/campus-hack" />');
    expect(jsonLdOf(html).offers).toMatchObject({ price: 0, availability: "https://schema.org/InStock" });
  });
});
