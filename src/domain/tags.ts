const MAX_TAG_LENGTH = 24;
const MAX_TAGS = 8;

export function canonicalTag(tag: string): string {
  return tag.trim().replace(/\s+/g, " ").toLowerCase();
}

export function cleanTag(raw: string): string | null {
  const display = raw.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
  if (!display) return null;
  return display;
}

export function addTag(existing: readonly string[], raw: string): string[] {
  const display = cleanTag(raw);
  if (!display) return [...existing];
  const key = canonicalTag(display);
  if (existing.some((tag) => canonicalTag(tag) === key)) return [...existing];
  if (existing.length >= MAX_TAGS) return [...existing];
  return [...existing, display];
}

export function removeTag(existing: readonly string[], tag: string): string[] {
  const key = canonicalTag(tag);
  return existing.filter((item) => canonicalTag(item) !== key);
}

export function sharedTags(left: readonly string[], right: readonly string[]): string[] {
  const leftKeys = new Set(left.map(canonicalTag).filter(Boolean));
  const seen = new Set<string>();
  const overlap: string[] = [];
  for (const tag of right) {
    const key = canonicalTag(tag);
    if (!key || !leftKeys.has(key) || seen.has(key)) continue;
    seen.add(key);
    overlap.push(tag);
  }
  return overlap;
}
