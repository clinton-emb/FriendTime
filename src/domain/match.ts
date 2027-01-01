import { distanceMiles } from "./geo";
import { labelEvent } from "./eventLabels";
import { sharedTags } from "./tags";
import type { Coordinates, ListedEvent, Person, Suggestion, TagStore } from "./types";

export const SEARCH_RADIUS_MILES = 25;

export function buildSuggestions(
  people: readonly Person[],
  events: readonly ListedEvent[],
  tags: TagStore,
  origin: Coordinates,
  radiusMiles = SEARCH_RADIUS_MILES,
): Suggestion[] {
  const peopleById = new Map(people.map((person) => [person.id, person]));

  return events
    .map((event) => {
      const eventTags = [...(tags.events[event.id] ?? []), ...labelEvent(event)];
      const matches = Object.entries(tags.people).flatMap(([personId, personTags]) => {
        const person = peopleById.get(personId);
        if (!person) return [];
        const overlap = sharedTags(personTags, eventTags);
        if (overlap.length === 0) return [];
        return [{ personId, name: person.name, sharedTags: overlap }];
      });
      matches.sort(
        (a, b) => b.sharedTags.length - a.sharedTags.length || a.name.localeCompare(b.name),
      );
      return {
        event,
        distanceMiles: distanceMiles(origin, event),
        matches,
      };
    })
    .filter((suggestion) => suggestion.distanceMiles <= radiusMiles)
    .sort((a, b) => {
      if (b.matches.length !== a.matches.length) return b.matches.length - a.matches.length;
      const sharedCount = (suggestion: Suggestion) =>
        suggestion.matches.reduce((sum, match) => sum + match.sharedTags.length, 0);
      const sharedDelta = sharedCount(b) - sharedCount(a);
      if (sharedDelta !== 0) return sharedDelta;
      return a.distanceMiles - b.distanceMiles;
    });
}
