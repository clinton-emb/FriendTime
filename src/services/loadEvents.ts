import * as Location from "expo-location";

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
    let response = await fetch(buildSerpApiUrl(location, apiKey));
    if (!response.ok) {
      throw new Error(`Event search failed (${response.status})`);
    }
    let events = mapSerpApiEvents(await response.json());
    if (events.length === 0) {
      const offsets = [
        { latitude: 0.01, longitude: 0 },
        { latitude: 0, longitude: 0.01 },
        { latitude: -0.01, longitude: 0 },
        { latitude: 0, longitude: -0.01 },
      ];
      for (const offset of offsets) {
        const nearbyPoint = {
          latitude: origin.latitude + offset.latitude,
          longitude: origin.longitude + offset.longitude,
        };
        try {
          response = await fetch(buildSerpApiUrl(location, apiKey, nearbyPoint));
          if (!response.ok) continue;
          events = mapSerpApiEvents(await response.json());
          if (events.length > 0) break;
        } catch {
          // Try the next nearby coordinate if this retry fails.
        }
      }
    }
    if (events.length === 0) {
      return {
        events: sampleEventsNear(origin),
        notice: "No public event listings came back for this city after nearby location searches, so sample events are shown instead.",
      };
    }
    return {
      events,
      notice:
        "Public event listings for your detected city. FriendTime sends your approximate city to SerpAPI and does not send your contacts or tags.",
    };
  } catch {
    return {
      events: sampleEventsNear(origin),
      notice: "The events listing could not be reached, so sample events are shown instead.",
    };
  }
}
