import * as Location from "expo-location";

import { distanceMiles } from "../domain/geo";
import { SEARCH_RADIUS_MILES } from "../domain/match";
import type { Coordinates, ListedEvent } from "../domain/types";
import { sampleEventsNear } from "./sampleData";
import { buildSerpApiUrl, mapSerpApiEvents } from "./serpApi";

const SAMPLE_NOTICE =
  "Showing sample listings around this position. Add EXPO_PUBLIC_SERPAPI_API_KEY to search public events near you. SerpAPI requests should use a protected backend in production.";

export async function loadEvents(origin: Coordinates): Promise<{
  events: ListedEvent[];
  notice: string;
}> {
  const apiKey = process.env.EXPO_PUBLIC_SERPAPI_API_KEY?.trim();
  if (!apiKey) {
    return { events: sampleEventsNear(origin), notice: SAMPLE_NOTICE };
  }

  try {
    const [place] = await Location.reverseGeocodeAsync(origin);
    const location = [place?.city, place?.region, place?.country].filter(Boolean).join(", ");
    if (!location) throw new Error("Could not determine a nearby city");
    const response = await fetch(buildSerpApiUrl(location, apiKey));
    if (!response.ok) {
      throw new Error(`Event search failed (${response.status})`);
    }
    const events = (await mapSerpApiEvents(await response.json(), async (address) => {
      const [result] = await Location.geocodeAsync(address);
      return result ? { latitude: result.latitude, longitude: result.longitude } : null;
    })).filter((event) => distanceMiles(origin, event) <= SEARCH_RADIUS_MILES);
    if (events.length === 0) {
      return {
        events: sampleEventsNear(origin),
        notice: "No geocodable public listings within 25 miles came back for this area, so sample events are shown instead.",
      };
    }
    return {
      events,
      notice:
        "Public event listings within 25 miles. FriendTime sends your approximate city to SerpAPI and does not send your contacts or tags.",
    };
  } catch {
    return {
      events: sampleEventsNear(origin),
      notice: "The events listing could not be reached, so sample events are shown instead.",
    };
  }
}
