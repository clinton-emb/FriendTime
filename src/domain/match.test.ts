import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEMO_ORIGIN, sampleEventsNear } from "../services/sampleData";
import {
  allowedTicketmasterParams,
  buildTicketmasterUrl,
  parseTicketmasterEvents,
  ticketmasterQueryKeys,
} from "../services/ticketmaster";
import { distanceMiles, offsetMiles } from "./geo";
import { buildSuggestions } from "./match";
import { addTag, sharedTags } from "./tags";
import type { ListedEvent, Person, TagStore } from "./types";

const alex: Person = { id: "sample-alex", name: "Alex Rivera", source: "sample" };
const jordan: Person = { id: "sample-jordan", name: "Jordan Lee", source: "sample" };

describe("tags", () => {
  it("treats different casing as the same tag", () => {
    assert.deepEqual(addTag(["Music"], " music "), ["Music"]);
    assert.deepEqual(sharedTags(["Live Music"], ["live music", "Food"]), ["live music"]);
  });
});

describe("suggestions", () => {
  it("matches people only when a private tag is on both the person and the event", () => {
    const events = sampleEventsNear(DEMO_ORIGIN);
    const tags: TagStore = {
      people: { "sample-alex": ["music"], "sample-jordan": ["Food"] },
      events: { "sample-jazz": ["Music"], "sample-market": ["food", "family"] },
    };

    const suggestions = buildSuggestions([alex, jordan], events, tags, DEMO_ORIGIN);
    const jazz = suggestions.find((item) => item.event.id === "sample-jazz");
    const market = suggestions.find((item) => item.event.id === "sample-market");

    assert.deepEqual(
      jazz?.matches.map((match) => match.name),
      ["Alex Rivera"],
    );
    assert.deepEqual(jazz?.matches[0]?.sharedTags, ["Music"]);
    assert.deepEqual(
      market?.matches.map((match) => match.name),
      ["Jordan Lee"],
    );
    assert.equal(suggestions[0]?.matches.length > 0, true);
  });

  it("drops events outside the search radius", () => {
    const far = offsetMiles(DEMO_ORIGIN, 80, 0);
    const event: ListedEvent = {
      id: "far-away",
      title: "Distant festival",
      venue: "Elsewhere",
      startsAt: null,
      latitude: far.latitude,
      longitude: far.longitude,
      category: "Music",
      source: "sample",
    };
    const tags: TagStore = {
      people: { "sample-alex": ["music"] },
      events: { "far-away": ["music"] },
    };
    assert.deepEqual(buildSuggestions([alex], [event], tags, DEMO_ORIGIN), []);
  });

  it("keeps sample events near the supplied position", () => {
    for (const event of sampleEventsNear(DEMO_ORIGIN)) {
      assert.ok(distanceMiles(DEMO_ORIGIN, event) < 10);
    }
  });
});

describe("ticketmaster query", () => {
  it("sends location and the API key, and has no place for a contact", () => {
    const url = buildTicketmasterUrl(DEMO_ORIGIN, 25, "test-key");
    assert.deepEqual(ticketmasterQueryKeys(url).sort(), [...allowedTicketmasterParams()].sort());
    const params = new URL(url).searchParams;
    assert.equal(params.get("latlong"), `${DEMO_ORIGIN.latitude},${DEMO_ORIGIN.longitude}`);
    assert.equal(params.get("apikey"), "test-key");
    assert.equal(url.includes("Alex"), false);
    assert.equal(url.includes("contact"), false);
  });

  it("keeps only listings that include a place", () => {
    const parsed = parseTicketmasterEvents({
      _embedded: {
        events: [
          {
            id: "evt-1",
            name: "City strings",
            url: "https://example.test/evt-1",
            dates: { start: { dateTime: "2026-06-01T20:00:00Z" } },
            classifications: [{ segment: { name: "Music" }, genre: { name: "Classical" } }],
            _embedded: {
              venues: [{ name: "Hall", location: { latitude: "47.61", longitude: "-122.33" } }],
            },
          },
          { id: "evt-2", name: "No venue yet" },
        ],
      },
    });
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]?.title, "City strings");
    assert.equal(parsed[0]?.category, "Music");
    assert.equal(parsed[0]?.source, "ticketmaster");
  });
});
