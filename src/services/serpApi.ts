import type { ListedEvent } from "../domain/types";

const ENDPOINT = "https://serpapi.com/search.json";

type SerpEvent = {
  title?: string;
  type?: string;
  date?: { start_date?: string; when?: string };
  address?: string[];
  venue?: { name?: string; address?: string };
  ticket_info?: { link?: string }[];
  link?: string;
  event_location_map?: { link?: string; image?: string };
  description?: string;
};

export function buildSerpApiUrl(location: string, apiKey: string): string {
  const url = new URL(ENDPOINT);
  url.searchParams.set("engine", "google_events");
  url.searchParams.set("q", `events in ${location}`);
  url.searchParams.set("location", location);
  url.searchParams.set("api_key", apiKey);
  return url.toString();
}

export function parseSerpApiEvents(payload: unknown): SerpEvent[] {
  const events = (payload as { events_results?: unknown } | null)?.events_results;
  return Array.isArray(events) ? (events as SerpEvent[]) : [];
}

export function mapSerpApiEvents(payload: unknown): ListedEvent[] {
  const events = parseSerpApiEvents(payload);
  return events.flatMap((event, index) => {
    if (!event.title) return [];
    const address = event.venue?.address ?? event.address?.join(", ") ?? "";
    return {
      id: `serp-${stableId(event.title)}-${index}`,
      title: event.title,
      venue: event.venue?.name ?? (address || "Venue not listed"),
      startsAt: event.date?.start_date ?? event.date?.when ?? null,
      category: event.type ?? event.description ?? "Event",
      source: "serpapi" as const,
      url: event.link ?? event.ticket_info?.[0]?.link,
    };
  });
}

function stableId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}
