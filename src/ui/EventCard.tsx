import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

import type { Suggestion } from "../domain/types";
import { labelEvent } from "../domain/eventLabels";
import { loadSerpApiEventDetails, type SerpApiEventDetails } from "../services/serpApi";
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
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(false);
  const [details, setDetails] = useState<SerpApiEventDetails | null>(null);

  function toggleDetails() {
    if (detailsOpen) {
      setDetailsOpen(false);
      return;
    }
    setDetailsOpen(true);
    if (!event.eventToken || details || detailsLoading) return;
    setDetailsLoading(true);
    setDetailsError(false);
    void loadSerpApiEventDetails(event.eventToken)
      .then(setDetails)
      .catch(() => setDetailsError(true))
      .finally(() => setDetailsLoading(false));
  }

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Show details for ${event.title}`}
        accessibilityState={{ expanded: detailsOpen }}
        onPress={toggleDetails}
        style={styles.titleRow}
      >
        <Text style={styles.title}>{event.title}</Text>
        <Text style={styles.detailsHint}>{detailsOpen ? "Hide details" : "Details"}</Text>
      </Pressable>
      <View style={styles.timeRow}>
        <Text style={styles.timePill}>{formatWhen(event.startsAt)}</Text>
        {distanceMiles !== null ? (
          <Text style={styles.distance}>{formatMiles(distanceMiles)}</Text>
        ) : null}
      </View>
      <Text style={styles.meta}>{event.venue}</Text>
      <View style={styles.badges}>
        {labelEvent(event).map((label) => (
          <Text key={label} style={styles.badge}>{label}</Text>
        ))}
        {event.source === "sample" ? <Text style={styles.badge}>Sample listing</Text> : null}
      </View>
      {detailsOpen ? (
        <View style={styles.detailPanel}>
          <Text style={styles.detailLabel}>Event time</Text>
          <Text style={styles.detailText}>{formatWhen(details?.startsAt ?? event.startsAt)}</Text>
          <Text style={styles.detailLabel}>Description</Text>
          <Text style={styles.detailText}>
            {detailsLoading
              ? "Loading full event details…"
              : details?.description || event.description || "The event listing does not include a description."}
          </Text>
          <Text style={styles.detailLabel}>Location</Text>
          <Text style={styles.detailText}>{details?.address || event.address || event.venue}</Text>
          {(details?.locationUrl || event.locationUrl)?.startsWith("https://") ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                const mapUrl = details?.locationUrl || event.locationUrl;
                if (mapUrl) void Linking.openURL(mapUrl).catch(() => undefined);
              }}
              style={styles.mapLink}
            >
              <Text style={styles.mapLinkText}>Open location in Maps</Text>
            </Pressable>
          ) : null}
          {detailsError ? (
            <Text style={styles.detailText}>Extra details were unavailable; showing listing information.</Text>
          ) : null}
        </View>
      ) : null}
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
  detailsHint: { color: colors.accent, fontSize: 12, fontWeight: "700" },
  timeRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  timePill: {
    alignSelf: "flex-start",
    backgroundColor: colors.matchSoft,
    borderRadius: 999,
    color: colors.match,
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  distance: { color: colors.accent, fontSize: 13, fontWeight: "700" },
  meta: { color: colors.muted, fontSize: 14 },
  detailPanel: { backgroundColor: colors.paper, borderRadius: 12, gap: 5, padding: 12 },
  detailLabel: { color: colors.ink, fontSize: 12, fontWeight: "700", marginTop: 3 },
  detailText: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  mapLink: { alignSelf: "flex-start", paddingVertical: 6 },
  mapLinkText: { color: colors.accent, fontSize: 14, fontWeight: "700" },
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
