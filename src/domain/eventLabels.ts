import type { ListedEvent } from "./types";

const LABEL_RULES: { label: string; terms: RegExp }[] = [
  { label: "Music", terms: /\b(concert|music|symphony|orchestra|jazz|dj|band|opera|festival)\b/i },
  { label: "Food & Drink", terms: /\b(food|drink|dining|chef|restaurant|tasting|brewery|wine|beer|market|brunch)\b/i },
  { label: "Outdoors", terms: /\b(hike|hiking|trail|camp|garden|park|nature|outdoor|bird|walk|run)\b/i },
  { label: "Arts & Culture", terms: /\b(art|gallery|museum|exhibit|exhibition|craft|culture|dance|theater|theatre|ballet)\b/i },
  { label: "Sports", terms: /\b(sport|game|match|tournament|soccer|football|basketball|baseball|hockey|tennis|marathon)\b/i },
  { label: "Family", terms: /\b(family|kids|children|child|puppet|storytime|all ages)\b/i },
  { label: "Comedy", terms: /\b(comedy|comedian|improv|stand-up|standup)\b/i },
  { label: "Nightlife", terms: /\b(nightlife|club|dance party|karaoke|bar crawl)\b/i },
  { label: "Community", terms: /\b(community|volunteer|meetup|neighborhood|fundraiser|charity)\b/i },
  { label: "Learning", terms: /\b(class|workshop|lecture|talk|seminar|conference|lesson|course)\b/i },
  { label: "Film", terms: /\b(film|movie|cinema|screening)\b/i },
];

export function labelEvent(event: Pick<ListedEvent, "title" | "category" | "venue">): string[] {
  const text = `${event.title} ${event.category} ${event.venue}`;
  const labels = LABEL_RULES.filter((rule) => rule.terms.test(text)).map((rule) => rule.label);
  return labels.length > 0 ? labels : [event.category || "Other"];
}
