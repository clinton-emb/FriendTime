import { SEARCH_RADIUS_MILES } from "../domain/match";
import type { Coordinates, ListedEvent } from "../domain/types";
import { sampleEventsNear } from "./sampleData";
import { buildTicketmasterUrl, parseTicketmasterEvents } from "./ticketmaster";

const SAMPLE_NOTICE =
  "Showing sample listings around this position. Organizers are not involved, and your contacts are not sent anywhere. Add EXPO_PUBLIC_TICKETMASTER_API_KEY to search public events near you.";

export async function loadEvents(origin: Coordinates): Promise<{
  events: ListedEvent[];
  notice: string;
}> {
  const apiKey = process.env.EXPO_PUBLIC_TICKETMASTER_API_KEY?.trim();
  if (!apiKey) {
    return { events: sampleEventsNear(origin), notice: SAMPLE_NOTICE };
  }

  try {
    const response = await fetch(buildTicketmasterUrl(origin, SEARCH_RADIUS_MILES, apiKey));
    if (!response.ok) {
      throw new Error(`Event search failed (${response.status})`);
    }
    const events = parseTicketmasterEvents(await response.json());
    if (events.length === 0) {
      return {
        events: sampleEventsNear(origin),
        notice: "No public listings came back for this area, so sample events are shown instead.",
      };
    }
    return {
      events,
      notice:
        "These are public listings near you. FriendTime does not tell organizers who you might invite. Tags you add stay on this device.",
    };
  } catch {
    return {
      events: sampleEventsNear(origin),
      notice: "The events listing could not be reached, so sample events are shown instead.",
    };
  }
}
