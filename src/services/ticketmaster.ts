import type { ListedEvent } from "../domain/types";
import type { Coordinates } from "../domain/types";

const ENDPOINT = "https://app.ticketmaster.com/discovery/v2/events.json";
const ALLOWED_PARAMS = ["apikey", "latlong", "radius", "unit", "size", "sort"] as const;

type TicketmasterEvent = {
  id?: string;
  name?: string;
  url?: string;
  dates?: { start?: { dateTime?: string; localDate?: string } };
  classifications?: { segment?: { name?: string }; genre?: { name?: string } }[];
  _embedded?: {
    venues?: { name?: string; location?: { latitude?: string; longitude?: string } }[];
  };
};

type TicketmasterResponse = {
  _embedded?: { events?: TicketmasterEvent[] };
};

export function buildTicketmasterUrl(
  origin: Coordinates,
  radiusMiles: number,
  apiKey: string,
): string {
  const url = new URL(ENDPOINT);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("latlong", `${origin.latitude},${origin.longitude}`);
  url.searchParams.set("radius", String(radiusMiles));
  url.searchParams.set("unit", "miles");
  url.searchParams.set("size", "20");
  url.searchParams.set("sort", "date,asc");
  return url.toString();
}

export function ticketmasterQueryKeys(url: string): string[] {
  return [...new URL(url).searchParams.keys()];
}

export function allowedTicketmasterParams(): readonly string[] {
  return ALLOWED_PARAMS;
}

export function parseTicketmasterEvents(payload: unknown): ListedEvent[] {
  const events = (payload as TicketmasterResponse | null)?._embedded?.events;
  if (!Array.isArray(events)) return [];

  return events.flatMap((event) => {
    const venue = event._embedded?.venues?.[0];
    const latitude = Number(venue?.location?.latitude);
    const longitude = Number(venue?.location?.longitude);
    if (!event.id || !event.name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return [];
    }
    const segment = event.classifications?.[0]?.segment?.name;
    const genre = event.classifications?.[0]?.genre?.name;
    const category = listingCategory(segment, genre);
    return [
      {
        id: event.id,
        title: event.name,
        venue: venue?.name || "Venue not listed",
        startsAt: event.dates?.start?.dateTime || event.dates?.start?.localDate || null,
        latitude,
        longitude,
        category,
        source: "ticketmaster" as const,
        url: event.url,
      },
    ];
  });
}

function listingCategory(segment?: string, genre?: string): string {
  const usable = [segment, genre].find((label) => label && !/undefined|miscellaneous/i.test(label));
  return usable || "Event";
}
