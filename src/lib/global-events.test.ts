import { describe, expect, it } from "vitest";
import {
  buildGlobalEventJsonLd,
  isGlobalEventBookable,
  canPubliclyReadGlobalEvent,
  formatGlobalEventDateTime,
  formatGlobalEventPrice,
  getGlobalEventCostStatus,
  globalEventSourceIdentityKey,
  hasValidGlobalEventLocation,
} from "@/lib/global-events";
import type { GlobalEvent } from "@/types/global-events";

const verifiedEvent: GlobalEvent = {
  id: "event-1",
  slug: "student-tech-summit",
  title: "Student Tech Summit",
  event_type: "conference",
  summary: "A verified technology conference.",
  full_description: null,
  organizer_name: "Campus Events",
  official_url: "https://example.org/register",
  source_url: null,
  country_code: "IN",
  city_id: "city-1",
  venue_name: "Convention Hall",
  format: "hybrid",
  eligibility: "University students",
  is_international: false,
  eligible_country_codes: [],
  timezone: "Asia/Kolkata",
  currency_code: "INR",
  price_amount: 1250,
  registration_deadline: null,
  starts_at: "2026-01-15T12:00:00.000Z",
  ends_at: "2026-01-15T15:00:00.000Z",
  source_identity: null,
  source_event_id: null,
  lifecycle_status: "scheduled",
  status: "published",
  is_verified: true,
  verified_at: "2026-01-01T00:00:00.000Z",
  last_verified_at: "2026-01-01T00:00:00.000Z",
  published_at: "2026-01-01T00:00:00.000Z",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

describe("global event publication visibility", () => {
  it("allows only verified published events", () => {
    expect(canPubliclyReadGlobalEvent({ status: "published", is_verified: true })).toBe(true);
    expect(canPubliclyReadGlobalEvent({ status: "pending", is_verified: true })).toBe(false);
    expect(canPubliclyReadGlobalEvent({ status: "published", is_verified: false })).toBe(false);
  });
});

describe("global event cost labels", () => {
  it("classifies zero cost as free, positive cost as paid, and missing cost as unknown", () => {
    expect(getGlobalEventCostStatus({ price_amount: 0 })).toBe("free");
    expect(getGlobalEventCostStatus({ price_amount: 1250 })).toBe("paid");
    expect(getGlobalEventCostStatus({ price_amount: null })).toBe("unknown");
  });

  it("formats the listing in its stated currency rather than converting the amount", () => {
    expect(formatGlobalEventPrice({ price_amount: 1250, currency_code: "INR" }, "en-IN")).toContain("₹");
    expect(formatGlobalEventPrice({ price_amount: 1250, currency_code: "INR" }, "en-IN")).toContain("1,250");
  });
});

describe("global event timezone display", () => {
  it("converts an event instant into the requested timezone", () => {
    expect(formatGlobalEventDateTime("2026-01-15T12:00:00.000Z", "Asia/Kolkata", "en-US")).toContain("5:30 PM");
    expect(formatGlobalEventDateTime("2026-01-15T12:00:00.000Z", "America/New_York", "en-US")).toContain("7:00 AM");
  });

  it("omits missing and invalid event dates", () => {
    expect(formatGlobalEventDateTime(null, "UTC", "en-US")).toBeNull();
    expect(formatGlobalEventDateTime("not-a-date", "UTC", "en-US")).toBeNull();
  });
});

describe("global event structured data", () => {
  it("includes only visible verified facts and reflects event attendance and price", () => {
    const jsonLd = buildGlobalEventJsonLd(verifiedEvent, "https://www.thebulletinbriefs.in/events/student-tech-summit", {
      cityName: "Bengaluru",
      countryName: "India",
    });

    expect(jsonLd).toMatchObject({
      "@type": "Event",
      name: "Student Tech Summit",
      eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
      startDate: "2026-01-15T12:00:00.000Z",
      organizer: { name: "Campus Events" },
      offers: { price: 1250, priceCurrency: "INR" },
    });
    expect(jsonLd?.location).toEqual(expect.arrayContaining([
      expect.objectContaining({ "@type": "Place", name: "Convention Hall" }),
      expect.objectContaining({ "@type": "VirtualLocation" }),
    ]));
  });

  it("does not generate structured data for unpublished or unverified listings", () => {
    expect(buildGlobalEventJsonLd({ ...verifiedEvent, status: "pending" }, "https://example.org/events/test")).toBeNull();
    expect(buildGlobalEventJsonLd({ ...verifiedEvent, is_verified: false }, "https://example.org/events/test")).toBeNull();
  });

  it("requires a valid event start rather than substituting a registration deadline", () => {
    expect(buildGlobalEventJsonLd({ ...verifiedEvent, starts_at: null, registration_deadline: "2026-01-10T12:00:00Z" }, "https://example.org/events/test")).toBeNull();
    expect(buildGlobalEventJsonLd({ ...verifiedEvent, starts_at: "2026-02-30" }, "https://example.org/events/test")).toBeNull();
  });

  it("includes the verified official website in organizer markup", () => {
    expect(buildGlobalEventJsonLd(verifiedEvent, "https://example.org/events/test")?.organizer).toMatchObject({ url: "https://example.org/register" });
  });

  it("includes a free offer when the recorded price is zero", () => {
    expect(buildGlobalEventJsonLd({ ...verifiedEvent, price_amount: 0 }, "https://example.org/events/test")).toMatchObject({
      isAccessibleForFree: true,
      offers: { price: 0, priceCurrency: "INR" },
    });
  });

  it("marks every offer with availability: open while bookable, sold out once closed, over or cancelled", () => {
    const url = "https://example.org/events/test";
    const before = Date.parse("2026-01-10T00:00:00Z");
    const after = Date.parse("2026-01-16T00:00:00Z");
    const availability = (event: GlobalEvent, now: number) =>
      (buildGlobalEventJsonLd(event, url, {}, now)?.offers as { availability?: string }).availability;

    expect(availability(verifiedEvent, before)).toBe("https://schema.org/InStock");
    expect(availability({ ...verifiedEvent, price_amount: 0 }, before)).toBe("https://schema.org/InStock");
    expect(availability(verifiedEvent, after)).toBe("https://schema.org/SoldOut");
    expect(availability({ ...verifiedEvent, registration_deadline: "2026-01-05T00:00:00Z" }, before)).toBe("https://schema.org/SoldOut");
    expect(availability({ ...verifiedEvent, lifecycle_status: "cancelled" }, before)).toBe("https://schema.org/SoldOut");
    expect(isGlobalEventBookable({ ...verifiedEvent, ends_at: null, registration_deadline: null }, before)).toBe(true);
  });

  it("never invents prices or performers for incomplete listings", () => {
    const schema = buildGlobalEventJsonLd({ ...verifiedEvent, price_amount: null }, "https://example.org/events/test");
    expect(schema).not.toHaveProperty("offers");
    expect(schema).not.toHaveProperty("isAccessibleForFree");
    expect(schema).not.toHaveProperty("performer");
  });
});

describe("global event location validation", () => {
  it("allows global online events but requires an ISO country and city for in-person or hybrid events", () => {
    expect(hasValidGlobalEventLocation("online", null, null)).toBe(true);
    expect(hasValidGlobalEventLocation("in_person", "IN", "city-1")).toBe(true);
    expect(hasValidGlobalEventLocation("hybrid", "GB", "city-2")).toBe(true);
    expect(hasValidGlobalEventLocation("in_person", "IN", null)).toBe(false);
    expect(hasValidGlobalEventLocation("hybrid", null, "city-2")).toBe(false);
    expect(hasValidGlobalEventLocation("online", "in", null)).toBe(false);
  });
});

describe("global event source identity", () => {
  it("normalizes source names and returns the same key for duplicate identities", () => {
    expect(globalEventSourceIdentityKey(" OrganizerFeed ", "evt-24 ")).toBe(
      globalEventSourceIdentityKey("organizerfeed", "evt-24"),
    );
    expect(globalEventSourceIdentityKey("organizerfeed", "evt-25")).not.toBe(
      globalEventSourceIdentityKey("organizerfeed", "evt-24"),
    );
    expect(globalEventSourceIdentityKey("organizerfeed", null)).toBeNull();
  });
});