import type { Coordinates, ListedEvent } from "../domain/types";

const ENDPOINT = "https://serpapi.com/search.json";

type SerpEvent = {
  title?: string;
  date?: { start_date?: string; when?: string };
  address?: string[];
  venue?: { name?: string; address?: string };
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

export async function mapSerpApiEvents(
  payload: unknown,
  geocode: (address: string) => Promise<Coordinates | null>,
): Promise<ListedEvent[]> {
  const events = parseSerpApiEvents(payload);
  const mapped: (ListedEvent | null)[] = [];
  for (let start = 0; start < events.length; start += 4) {
    const batch = events.slice(start, start + 4);
    const results = await Promise.all(
      batch.map(async (event, batchIndex) => {
        const index = start + batchIndex;
      const address = event.venue?.address ?? event.address?.join(", ") ?? "";
      const point = address ? await geocode(address).catch(() => null) : null;
      if (!event.title || !point) return null;
      return {
        id: `serp-${stableId(event.title)}-${index}`,
        title: event.title,
        venue: event.venue?.name ?? (address || "Venue not listed"),
        startsAt: event.date?.start_date ?? event.date?.when ?? null,
        latitude: point.latitude,
        longitude: point.longitude,
        category: event.description ?? "Event",
        source: "serpapi" as const,
        url: event.link,
      };
      }),
    );
    mapped.push(...results);
  }
  return mapped.filter((event) => event !== null) as ListedEvent[];
}

function stableId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}
