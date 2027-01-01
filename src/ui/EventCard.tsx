import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Suggestion } from "../domain/types";
import { labelEvent } from "../domain/eventLabels";
import { formatMiles, formatWhen } from "./format";
import { TagEditor } from "./TagEditor";
import { colors } from "./theme";

type EventCardProps = {
  suggestion: Suggestion;
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  showMatches: boolean;
};

export function EventCard({ suggestion, tags, onChangeTags, showMatches }: EventCardProps) {
  const { event, distanceMiles, matches } = suggestion;
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{event.title}</Text>
        {distanceMiles !== null ? (
          <Text style={styles.distance}>{formatMiles(distanceMiles)}</Text>
        ) : null}
      </View>
      <Text style={styles.meta}>
        {formatWhen(event.startsAt)} · {event.venue}
      </Text>
      <View style={styles.badges}>
        {labelEvent(event).map((label) => (
          <Text key={label} style={styles.badge}>{label}</Text>
        ))}
        {event.source === "sample" ? <Text style={styles.badge}>Sample listing</Text> : null}
      </View>
      {showMatches ? (
        matches.length > 0 ? (
          <View style={styles.matches}>
            {matches.map((match) => (
              <Text key={match.personId} style={styles.matchText}>
                {match.name} · {match.sharedTags.join(", ")}
              </Text>
            ))}
          </View>
        ) : (
          <Text style={styles.unmatched}>No tagged friends overlap with this event yet.</Text>
        )
      ) : null}
      <TagEditor tags={tags} onChange={onChangeTags} />
    </View>
  );
}

export function NoticeList({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null;
  return (
    <View style={styles.notices}>
      {notices.map((notice) => (
        <Text key={notice} style={styles.notice}>
          {notice}
        </Text>
      ))}
    </View>
  );
}

type Tab = "ideas" | "people" | "events";

export function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const tabs: { id: Tab; label: string }[] = [
    { id: "ideas", label: "Ideas" },
    { id: "people", label: "People" },
    { id: "events", label: "Events" },
  ];
  return (
    <View style={styles.tabs}>
      {tabs.map((item) => {
        const selected = item.id === tab;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={item.label}
            onPress={() => onChange(item.id)}
            style={[styles.tab, selected && styles.tabSelected]}
          >
            <Text style={[styles.tabText, selected && styles.tabTextSelected]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  },
  titleRow: { alignItems: "flex-start", flexDirection: "row", gap: 12, justifyContent: "space-between" },
  title: { color: colors.ink, flex: 1, fontSize: 17, fontWeight: "700" },
  distance: { color: colors.accent, fontSize: 13, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 14 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  badge: {
    backgroundColor: colors.paper,
    borderRadius: 999,
    color: colors.muted,
    fontSize: 12,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  matches: { backgroundColor: colors.matchSoft, borderRadius: 12, gap: 4, padding: 10 },
  matchText: { color: colors.match, fontSize: 14, fontWeight: "600" },
  unmatched: { color: colors.muted, fontSize: 13 },
  notices: { gap: 8 },
  notice: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  tabs: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    padding: 4,
  },
  tab: { borderRadius: 10, flex: 1, paddingVertical: 8 },
  tabSelected: { backgroundColor: colors.ink },
  tabText: { color: colors.muted, fontSize: 14, fontWeight: "700", textAlign: "center" },
  tabTextSelected: { color: colors.white },
});
