export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Person = {
  id: string;
  name: string;
  source: "device" | "sample";
};

export type ListedEvent = {
  id: string;
  title: string;
  venue: string;
  startsAt: string | null;
  description?: string | null;
  address?: string | null;
  locationUrl?: string;
  eventToken?: string;
  latitude?: number;
  longitude?: number;
  category: string;
  source: "serpapi" | "sample";
  url?: string;
};

export type TagStore = {
  people: Record<string, string[]>;
  events: Record<string, string[]>;
};

export type FriendMatch = {
  personId: string;
  name: string;
  sharedTags: string[];
};

export type Suggestion = {
  event: ListedEvent;
  distanceMiles: number | null;
  matches: FriendMatch[];
};

export const EMPTY_TAGS: TagStore = { people: {}, events: {} };
