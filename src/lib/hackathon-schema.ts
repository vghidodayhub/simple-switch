import type { Hackathon } from "@/types/hackathons";
import { isRegistrationOpen } from "./hackathon-utils.js";
import { eventSchemaDate, eventSchemaUrl } from "./event-schema-values.js";

export type HackathonSchemaEvent = Pick<Hackathon,
  "mode" | "event_start_date" | "event_end_date" | "entry_fee_inr" | "is_free_entry" |
  "title" | "short_description" | "tagline" | "event_status" | "organizer_name" |
  "organizer_url" | "online_url" | "official_url" | "venue_name" | "city" | "state" |
  "registration_open" | "registration_deadline"
>;

export function buildHackathonEventJsonLd(event: HackathonSchemaEvent, poster: string | null, canonicalUrl: string) {
  const startDate = eventSchemaDate(event.event_start_date);
  if (!startDate) return null;
  const endDate = eventSchemaDate(event.event_end_date);
  const organizerUrl = eventSchemaUrl(event.organizer_url) || eventSchemaUrl(event.official_url);
  const isOnline = event.mode === "online";
  const attendanceMode = event.mode === "in_person"
    ? "https://schema.org/OfflineEventAttendanceMode"
    : event.mode === "hybrid"
      ? "https://schema.org/MixedEventAttendanceMode"
      : "https://schema.org/OnlineEventAttendanceMode";
  const price = event.entry_fee_inr !== null && Number.isFinite(event.entry_fee_inr) && event.entry_fee_inr >= 0
    ? event.entry_fee_inr
    : event.is_free_entry === true ? 0 : null;

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.short_description || event.tagline || event.title,
    startDate,
    ...(endDate ? { endDate } : {}),
    eventAttendanceMode: attendanceMode,
    eventStatus: event.event_status === "cancelled"
      ? "https://schema.org/EventCancelled"
      : event.event_status === "postponed"
        ? "https://schema.org/EventPostponed"
        : "https://schema.org/EventScheduled",
    organizer: {
      "@type": "Organization",
      name: event.organizer_name,
      ...(organizerUrl ? { url: organizerUrl } : {}),
    },
    location: isOnline
      ? { "@type": "VirtualLocation", url: event.online_url || event.official_url }
      : {
          "@type": "Place",
          name: event.venue_name || [event.city, event.state].filter(Boolean).join(", ") || "India",
          address: {
            "@type": "PostalAddress",
            ...(event.city ? { addressLocality: event.city } : {}),
            ...(event.state ? { addressRegion: event.state } : {}),
            addressCountry: "IN",
          },
        },
    ...(price !== null ? {
      isAccessibleForFree: price === 0,
      offers: {
        "@type": "Offer",
        price,
        priceCurrency: "INR",
        url: event.official_url,
        availability: isRegistrationOpen(event) ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      },
    } : {}),
    ...(poster ? { image: new URL(poster, canonicalUrl).toString() } : {}),
    url: canonicalUrl,
  };
}
