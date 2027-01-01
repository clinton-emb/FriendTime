import type { ListedEvent } from "../domain/types";

const ENDPOINT = "https://serpapi.com/search.json";

type SerpEvent = {
  title?: string;
  type?: string;
  date?: { start_date?: string; when?: string };
  address?: string[];
  venue?: { name?: string; address?: string };
  ticket_info?: { link?: string }[];
  event_token?: string;
  link?: string;
  event_location_map?: { link?: string; image?: string };
  description?: string;
};

export function buildSerpApiUrl(
  location: string,
  apiKey: string,
  coordinates?: { latitude: number; longitude: number },
): string {
  const url = new URL(ENDPOINT);
  url.searchParams.set("engine", "google_events");
  url.searchParams.set("q", `events in ${location}`);
  if (coordinates) {
    url.searchParams.set("uule", encodeUuleCoordinates(coordinates.latitude, coordinates.longitude));
  } else {
    url.searchParams.set("location", location);
  }
  url.searchParams.set("api_key", apiKey);
  return url.toString();
}

export function encodeUuleCoordinates(latitude: number, longitude: number): string {
  const payload = [
    "role:1",
    "producer:12",
    "provenance:0",
    `timestamp:${Date.now() * 1000}`,
    "latlng{",
    `latitude_e7:${Math.round(latitude * 10_000_000)}`,
    `longitude_e7:${Math.round(longitude * 10_000_000)}`,
    "}",
    "radius:-1",
    "",
  ].join("\n");
  return `a+${encodeBase64(payload)}`;
}

function encodeBase64(value: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let output = "";
  for (let index = 0; index < value.length; index += 3) {
    const first = value.charCodeAt(index);
    const hasSecond = index + 1 < value.length;
    const hasThird = index + 2 < value.length;
    const second = hasSecond ? value.charCodeAt(index + 1) : 0;
    const third = hasThird ? value.charCodeAt(index + 2) : 0;
    output += alphabet[first >> 2];
    output += alphabet[((first & 3) << 4) | (second >> 4)];
    output += hasSecond ? alphabet[((second & 15) << 2) | (third >> 6)] : "=";
    output += hasThird ? alphabet[third & 63] : "=";
  }
  return output;
}

export function parseSerpApiEvents(payload: unknown): SerpEvent[] {
  const events = (payload as { events_results?: unknown } | null)?.events_results;
  return Array.isArray(events) ? (events as SerpEvent[]) : [];
}

export function mapSerpApiEvents(payload: unknown): ListedEvent[] {
  const events = parseSerpApiEvents(payload);
  return events.flatMap((event, index) => {
    if (!event.title) return [];
    const addressLines = event.address ?? [];
    const address = event.venue?.address ?? addressLines.join(", ");
    return {
      id: `serp-${stableId(event.title)}-${index}`,
      title: event.title,
      venue: event.venue?.name ?? addressLines[0] ?? (address || "Venue not listed"),
      startsAt: event.date?.when ?? event.date?.start_date ?? null,
      description: event.description ?? event.type ?? null,
      address: address || null,
      locationUrl: event.event_location_map?.link,
      eventToken: event.event_token,
      category: event.type ?? event.description ?? "Event",
      source: "serpapi" as const,
      url: event.link ?? event.ticket_info?.[0]?.link,
    };
  });
}

export type SerpApiEventDetails = {
  startsAt: string | null;
  description: string | null;
  address: string | null;
  locationUrl?: string;
};

const eventDetailsCache = new Map<string, SerpApiEventDetails>();

export async function loadSerpApiEventDetails(
  eventToken: string,
): Promise<SerpApiEventDetails | null> {
  const cached = eventDetailsCache.get(eventToken);
  if (cached) return cached;
  const apiKey = process.env.EXPO_PUBLIC_SERPAPI_API_KEY?.trim();
  if (!apiKey) return null;

  const url = new URL(ENDPOINT);
  url.searchParams.set("engine", "google_event_details");
  url.searchParams.set("event_token", eventToken);
  url.searchParams.set("api_key", apiKey);
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Event details failed (${response.status})`);
  const payload = (await response.json()) as {
    event_details?: {
      date?: { start_date?: string; when?: string };
      description?: string;
      address?: string[];
      local_map?: { link?: string };
    };
  };
  const detail = payload.event_details;
  if (!detail) return null;

  const mapped: SerpApiEventDetails = {
    startsAt: detail.date?.when ?? detail.date?.start_date ?? null,
    description: detail.description ?? null,
    address: detail.address?.join(", ") ?? null,
    locationUrl: detail.local_map?.link,
  };
  eventDetailsCache.set(eventToken, mapped);
  return mapped;
}

function stableId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}
