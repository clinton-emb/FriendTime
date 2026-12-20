import { offsetMiles } from "../domain/geo";
import type { Coordinates, ListedEvent, Person } from "../domain/types";

export const DEMO_ORIGIN: Coordinates = {
  latitude: 47.6062,
  longitude: -122.3321,
};

export const SAMPLE_PEOPLE: Person[] = [
  { id: "sample-alex", name: "Alex Rivera", source: "sample" },
  { id: "sample-jordan", name: "Jordan Lee", source: "sample" },
  { id: "sample-sam", name: "Sam Patel", source: "sample" },
  { id: "sample-casey", name: "Casey Nguyen", source: "sample" },
  { id: "sample-riley", name: "Riley Chen", source: "sample" },
];

const SAMPLE_EVENT_TEMPLATES = [
  {
    id: "sample-jazz",
    title: "Riverside jazz night",
    venue: "River Hall",
    category: "Music",
    milesNorth: 1.2,
    milesEast: 0.4,
    hoursAhead: 30,
  },
  {
    id: "sample-market",
    title: "Saturday market breakfast",
    venue: "Town Square",
    category: "Food",
    milesNorth: -0.6,
    milesEast: 1.5,
    hoursAhead: 54,
  },
  {
    id: "sample-trail",
    title: "Hill trail walk",
    venue: "Cedar Trailhead",
    category: "Outdoors",
    milesNorth: 2.4,
    milesEast: -1.1,
    hoursAhead: 78,
  },
  {
    id: "sample-games",
    title: "Board game cafe",
    venue: "Table & Co",
    category: "Games",
    milesNorth: 0.3,
    milesEast: -0.8,
    hoursAhead: 26,
  },
  {
    id: "sample-gallery",
    title: "Gallery open house",
    venue: "North Room",
    category: "Art",
    milesNorth: -1.8,
    milesEast: -0.2,
    hoursAhead: 100,
  },
];

export function sampleEventsNear(origin: Coordinates, now = Date.now()): ListedEvent[] {
  return SAMPLE_EVENT_TEMPLATES.map((template) => {
    const point = offsetMiles(origin, template.milesNorth, template.milesEast);
    return {
      id: template.id,
      title: template.title,
      venue: template.venue,
      startsAt: new Date(now + template.hoursAhead * 60 * 60 * 1000).toISOString(),
      latitude: point.latitude,
      longitude: point.longitude,
      category: template.category,
      source: "sample",
    };
  });
}
