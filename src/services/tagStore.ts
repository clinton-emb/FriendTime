import AsyncStorage from "@react-native-async-storage/async-storage";

import { addTag, cleanTag } from "../domain/tags";
import { EMPTY_TAGS, type TagStore } from "../domain/types";

const STORAGE_KEY = "friendtime.tags.v1";

export async function loadTagStore(): Promise<TagStore> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_TAGS;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_TAGS;
    const record = parsed as { people?: unknown; events?: unknown };
    return {
      people: sanitizeMap(record.people),
      events: sanitizeMap(record.events),
    };
  } catch {
    return EMPTY_TAGS;
  }
}

export async function saveTagStore(tags: TagStore): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tags));
}

function sanitizeMap(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object") return {};
  const cleaned: Record<string, string[]> = {};
  for (const [id, tags] of Object.entries(value)) {
    if (!Array.isArray(tags)) continue;
    cleaned[id] = tags.reduce<string[]>((existing, tag) => {
      if (typeof tag !== "string" || !cleanTag(tag)) return existing;
      return addTag(existing, tag);
    }, []);
  }
  return cleaned;
}
