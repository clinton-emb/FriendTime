import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEMO_ORIGIN, sampleEventsNear } from "../services/sampleData";
import { buildSerpApiUrl, mapSerpApiEvents } from "../services/serpApi";
import { labelEvent } from "./eventLabels";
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
  it("matches friend tags against automatic event labels", () => {
    const event: ListedEvent = {
      id: "concert",
      title: "Jazz at the Hall",
      venue: "Downtown Theater",
      startsAt: null,
      latitude: DEMO_ORIGIN.latitude,
      longitude: DEMO_ORIGIN.longitude,
      category: "Live performance",
      source: "serpapi",
    };
    assert.deepEqual(labelEvent(event), ["Music", "Arts & Culture"]);
    const tags: TagStore = { people: { "sample-alex": ["music"] }, events: {} };
    const suggestion = buildSuggestions([alex], [event], tags, DEMO_ORIGIN)[0];
    assert.deepEqual(suggestion?.matches[0]?.sharedTags, ["Music"]);
  });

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

  it("keeps events without applying a radius cutoff", () => {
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
    const suggestions = buildSuggestions([alex], [event], tags, DEMO_ORIGIN);
    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0]?.distanceMiles, 80);
  });

  it("keeps sample events near the supplied position", () => {
    for (const event of sampleEventsNear(DEMO_ORIGIN)) {
      assert.ok(
        event.latitude !== undefined &&
          event.longitude !== undefined &&
          distanceMiles(DEMO_ORIGIN, { latitude: event.latitude, longitude: event.longitude }) < 10,
      );
    }
  });
});

describe("SerpAPI event search", () => {
  it("sends a city and API key without any contact data", () => {
    const url = buildSerpApiUrl("Seattle, WA", "test-key");
    const params = new URL(url).searchParams;
    assert.equal(params.get("engine"), "google_events");
    assert.equal(params.get("q"), "events in Seattle, WA");
    assert.equal(params.get("location"), "Seattle, WA");
    assert.equal(params.get("api_key"), "test-key");
    assert.equal(url.includes("Alex"), false);
    assert.equal(url.includes("contact"), false);
  });

  it("uses a coordinate UULE on fallback searches without a city location parameter", () => {
    const url = buildSerpApiUrl("Claremont, California, United States", "test-key", {
      latitude: 33.99,
      longitude: -117.76,
    });
    const params = new URL(url).searchParams;
    assert.equal(params.get("location"), null);
    assert.match(params.get("uule") ?? "", /^a\+/);
    assert.equal(params.get("q"), "events in Claremont, California, United States");
  });

  it("keeps public listings without geocoding venues", () => {
    const parsed = mapSerpApiEvents({ events_results: [
      {
        title: "City strings",
        venue: { name: "Hall" },
        address: ["Hall", "123 Main St, Seattle, WA 98101"],
        type: "Music",
        event_token: "event-token",
        date: { start_date: "2026-06-01", when: "Mon, Jun 1, 2026, 8:00 PM" },
      },
      { title: "No venue yet" },
    ] });
    assert.equal(parsed.length, 2);
    assert.equal(parsed[0]?.title, "City strings");
    assert.equal(parsed[0]?.venue, "Hall");
    assert.equal(parsed[0]?.source, "serpapi");
    assert.equal(parsed[0]?.category, "Music");
    assert.equal(parsed[0]?.latitude, undefined);
    assert.equal(parsed[0]?.startsAt, "Mon, Jun 1, 2026, 8:00 PM");
    assert.equal(parsed[0]?.address, "Hall, 123 Main St, Seattle, WA 98101");
    assert.equal(parsed[0]?.eventToken, "event-token");
    assert.equal(parsed[1]?.venue, "Venue not listed");
  });

  it("handles missing event results", () => {
    assert.deepEqual(mapSerpApiEvents({}), []);
  });
});
