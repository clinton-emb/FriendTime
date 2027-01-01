import { distanceMiles } from "./geo";
import { labelEvent } from "./eventLabels";
import { sharedTags } from "./tags";
import type { Coordinates, ListedEvent, Person, Suggestion, TagStore } from "./types";

export function buildSuggestions(
  people: readonly Person[],
  events: readonly ListedEvent[],
  tags: TagStore,
  origin: Coordinates,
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
        distanceMiles:
          event.latitude !== undefined && event.longitude !== undefined
            ? distanceMiles(origin, { latitude: event.latitude, longitude: event.longitude })
            : null,
        matches,
      };
    })
    .sort((a, b) => {
      if (b.matches.length !== a.matches.length) return b.matches.length - a.matches.length;
      const sharedCount = (suggestion: Suggestion) =>
        suggestion.matches.reduce((sum, match) => sum + match.sharedTags.length, 0);
      const sharedDelta = sharedCount(b) - sharedCount(a);
      if (sharedDelta !== 0) return sharedDelta;
      if (a.distanceMiles === null) return b.distanceMiles === null ? 0 : 1;
      if (b.distanceMiles === null) return -1;
      return a.distanceMiles - b.distanceMiles;
    });
}
