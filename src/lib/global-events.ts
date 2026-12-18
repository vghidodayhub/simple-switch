import type { GlobalEvent, GlobalEventFormat } from "@/types/global-events";
import { eventSchemaDate, eventSchemaUrl } from "./event-schema-values.js";

export function canPubliclyReadGlobalEvent(
  event: Pick<GlobalEvent, "status" | "is_verified">,
): boolean {
  return event.status === "published" && event.is_verified;
}

export type GlobalEventCostStatus = "free" | "paid" | "unknown";

export function getGlobalEventCostStatus(
  event: Pick<GlobalEvent, "price_amount">,
): GlobalEventCostStatus {
  if (event.price_amount === null) return "unknown";
  return event.price_amount <= 0 ? "free" : "paid";
}

export function formatGlobalEventPrice(
  event: Pick<GlobalEvent, "price_amount" | "currency_code">,
  locale?: string,
): string {
  const costStatus = getGlobalEventCostStatus(event);
  if (costStatus === "free") return "Free";
  if (costStatus === "unknown" || event.price_amount === null) return "Cost not listed";
  if (!event.currency_code) return `${event.price_amount} (currency not listed)`;

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: event.currency_code,
      maximumFractionDigits: 2,
    }).format(event.price_amount);
  } catch {
    return `${event.price_amount} ${event.currency_code}`;
  }
}

export function formatGlobalEventDateTime(
  value: string | null,
  timeZone: string,
  locale?: string,
): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }
}

export type GlobalEventSchemaLocation = {
  cityName?: string | null;
  countryName?: string | null;
};

/**
 * Whether tickets or places can still be taken: not cancelled, not over, and
 * the registration deadline (when one is listed) has not passed.
 */
export function isGlobalEventBookable(
  event: Pick<GlobalEvent, "lifecycle_status" | "registration_deadline" | "starts_at" | "ends_at">,
  now: number = Date.now(),
): boolean {
  if (event.lifecycle_status === "cancelled") return false;
  const deadline = Date.parse(event.registration_deadline || "");
  if (Number.isFinite(deadline) && deadline < now) return false;
  const end = Date.parse(event.ends_at || event.starts_at || "");
  return !(Number.isFinite(end) && end < now);
}

export function buildGlobalEventJsonLd(
  event: GlobalEvent,
  canonicalUrl: string,
  locationNames: GlobalEventSchemaLocation = {},
  now: number = Date.now(),
): Record<string, unknown> | null {
  if (!canPubliclyReadGlobalEvent(event)) return null;

  const startDate = eventSchemaDate(event.starts_at);
  if (!startDate) return null;
  const officialUrl = eventSchemaUrl(event.official_url);
  const physicalLocation = event.format !== "online" && (event.venue_name || event.city_id || event.country_code)
    ? {
        "@type": "Place",
        ...(event.venue_name ? { name: event.venue_name } : {}),
        address: {
          "@type": "PostalAddress",
          ...(locationNames.cityName ? { addressLocality: locationNames.cityName } : {}),
          ...((locationNames.countryName || event.country_code)
            ? { addressCountry: locationNames.countryName || event.country_code }
            : {}),
        },
      }
    : null;
  const virtualLocation = event.format !== "in_person" && officialUrl
    ? { "@type": "VirtualLocation", url: officialUrl }
    : null;
  const locations = [physicalLocation, virtualLocation].filter(Boolean);
  const attendanceMode = event.format === "online"
    ? "https://schema.org/OnlineEventAttendanceMode"
    : event.format === "hybrid"
      ? "https://schema.org/MixedEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode";
  const eventStatus = event.lifecycle_status === "cancelled"
    ? "https://schema.org/EventCancelled"
    : event.lifecycle_status === "postponed"
      ? "https://schema.org/EventPostponed"
      : event.lifecycle_status === "moved_online"
        ? "https://schema.org/EventMovedOnline"
        : "https://schema.org/EventScheduled";
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    url: canonicalUrl,
    eventAttendanceMode: attendanceMode,
    eventStatus,
    organizer: {
      "@type": "Organization",
      name: event.organizer_name,
      ...(officialUrl ? { url: officialUrl } : {}),
    },
    startDate,
  };

  const description = event.summary || event.full_description;
  const endDate = eventSchemaDate(event.ends_at);
  if (description) schema.description = description;
  if (endDate) schema.endDate = endDate;
  if (locations.length === 1) schema.location = locations[0];
  else if (locations.length > 1) schema.location = locations;
  if (event.price_amount !== null && Number.isFinite(event.price_amount) && event.price_amount >= 0) {
    schema.isAccessibleForFree = event.price_amount === 0;
    schema.offers = {
      "@type": "Offer",
      price: event.price_amount,
      ...(event.currency_code && /^[A-Z]{3}$/.test(event.currency_code)
        ? { priceCurrency: event.currency_code }
        : {}),
      ...(officialUrl ? { url: officialUrl } : {}),
      // Google requires availability on every Event offer.
      availability: isGlobalEventBookable(event, now)
        ? "https://schema.org/InStock"
        : "https://schema.org/SoldOut",
    };
  }
  return schema;
}

export function hasValidGlobalEventLocation(
  format: GlobalEventFormat,
  countryCode: string | null | undefined,
  cityId: string | null | undefined,
): boolean {
  const country = countryCode?.trim() ?? "";
  const city = cityId?.trim() ?? "";

  if (country && !/^[A-Z]{2}$/.test(country)) return false;
  if (city && !country) return false;
  if (format === "online") return true;

  return Boolean(country && city);
}

export function globalEventSourceIdentityKey(
  sourceIdentity: string | null | undefined,
  sourceEventId: string | null | undefined,
): string | null {
  const identity = sourceIdentity?.trim().toLocaleLowerCase() ?? "";
  const eventId = sourceEventId?.trim() ?? "";
  if (!identity || !eventId) return null;

  return JSON.stringify([identity, eventId]);
}