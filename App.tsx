import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { buildSuggestions } from "./src/domain/match";
import { EMPTY_TAGS, type Coordinates, type ListedEvent, type Person, type TagStore } from "./src/domain/types";
import { loadEvents } from "./src/services/loadEvents";
import { loadOrigin } from "./src/services/loadOrigin";
import { loadPeople } from "./src/services/loadPeople";
import { loadTagStore, saveTagStore } from "./src/services/tagStore";
import { EventCard, NoticeList, TabBar } from "./src/ui/EventCard";
import { TagEditor } from "./src/ui/TagEditor";
import { colors } from "./src/ui/theme";

type Tab = "ideas" | "people" | "events";

export default function App() {
  const [tab, setTab] = useState<Tab>("ideas");
  const [people, setPeople] = useState<Person[]>([]);
  const [events, setEvents] = useState<ListedEvent[]>([]);
  const [tags, setTags] = useState<TagStore>(EMPTY_TAGS);
  const [origin, setOrigin] = useState<Coordinates | null>(null);
  const [usingDemo, setUsingDemo] = useState(false);
  const [notices, setNotices] = useState<{ location: string; people: string; events: string }>({
    location: "",
    people: "",
    events: "",
  });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const hydrated = useRef(false);

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    void saveTagStore(tags);
  }, [tags]);

  const suggestions = useMemo(
    () => (origin ? buildSuggestions(people, events, tags, origin) : []),
    [people, events, tags, origin],
  );
  const matched = suggestions.filter((item) => item.matches.length > 0);
  const nearby = suggestions.filter((item) => item.matches.length === 0);
  const ideaNotices = [notices.location, notices.people, notices.events].filter(Boolean);
  const visiblePeople = people.filter((person) =>
    person.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function refresh() {
    setLoading(true);
    const [location, loadedPeople] = await Promise.all([loadOrigin(), loadPeople()]);
    const loadedEvents = await loadEvents(location.origin);
    if (!hydrated.current) {
      setTags(await loadTagStore());
      hydrated.current = true;
    }
    setOrigin(location.origin);
    setUsingDemo(location.usingDemo);
    setPeople(loadedPeople.people);
    setEvents(loadedEvents.events);
    setNotices({
      location: location.notice,
      people: loadedPeople.notice,
      events: loadedEvents.notice,
    });
    setLoading(false);
  }

  function updatePersonTags(personId: string, next: string[]) {
    setTags((current) => ({ ...current, people: { ...current.people, [personId]: next } }));
  }

  function updateEventTags(eventId: string, next: string[]) {
    setTags((current) => ({ ...current, events: { ...current.events, [eventId]: next } }));
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>FriendTime</Text>
          <Text style={styles.subtitle}>
            Nearby public events, matched to people you tag. Contacts stay on this phone.
          </Text>
          {origin ? (
            <Text style={styles.location}>
              {usingDemo ? "Demo location" : "Your location"} · {origin.latitude.toFixed(2)},{" "}
              {origin.longitude.toFixed(2)}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh"
          onPress={() => void refresh()}
          style={styles.refresh}
        >
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>
      <TabBar tab={tab} onChange={setTab} />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.subtitle}>Looking up events near you…</Text>
        </View>
      ) : tab === "ideas" ? (
        <ScrollView contentContainerStyle={styles.list}>
          <NoticeList notices={ideaNotices} />
          <Text style={styles.section}>Friends who fit</Text>
          {matched.length === 0 ? (
            <Text style={styles.empty}>
              Tag a person and an event with the same word, such as music or hiking. FriendTime
              compares those tags on this device. The event listing never learns who your contacts
              are.
            </Text>
          ) : (
            matched.map((suggestion) => (
              <EventCard
                key={suggestion.event.id}
                suggestion={suggestion}
                tags={tags.events[suggestion.event.id] ?? []}
                onChangeTags={(next) => updateEventTags(suggestion.event.id, next)}
                showMatches
              />
            ))
          )}
          <Text style={styles.section}>Other nearby</Text>
          {nearby.length === 0 ? (
            <Text style={styles.empty}>No other event listings found for this city.</Text>
          ) : (
            nearby.map((suggestion) => (
              <EventCard
                key={suggestion.event.id}
                suggestion={suggestion}
                tags={tags.events[suggestion.event.id] ?? []}
                onChangeTags={(next) => updateEventTags(suggestion.event.id, next)}
                showMatches
              />
            ))
          )}
        </ScrollView>
      ) : tab === "people" ? (
        <FlatList
          data={visiblePeople}
          keyExtractor={(person) => person.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <NoticeList notices={[notices.people].filter(Boolean)} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search people"
                placeholderTextColor={colors.muted}
                style={styles.search}
                accessibilityLabel="Search people"
                autoCapitalize="none"
              />
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.person}>
              <Text style={styles.personName}>{item.name}</Text>
              <Text style={styles.personSource}>
                {item.source === "device" ? "From this phone" : "Sample person"}
              </Text>
              <TagEditor
                tags={tags.people[item.id] ?? []}
                onChange={(next) => updatePersonTags(item.id, next)}
              />
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No people match that search.</Text>}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          <NoticeList notices={[notices.events, notices.location].filter(Boolean)} />
          <Text style={styles.helper}>
            Events get automatic topic labels from their title, category, and venue. Those labels
            can match your friends’ tags; you can also add your own event tags below. Tags stay on
            this device.
          </Text>
          {suggestions.map((suggestion) => (
            <EventCard
              key={suggestion.event.id}
              suggestion={suggestion}
              tags={tags.events[suggestion.event.id] ?? []}
              onChangeTags={(next) => updateEventTags(suggestion.event.id, next)}
              showMatches={false}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.paper,
    flex: 1,
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 54,
    paddingBottom: 16,
  },
  header: { alignItems: "flex-start", flexDirection: "row", gap: 12 },
  headerText: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 28, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  location: { color: colors.ink, fontSize: 13, fontWeight: "600" },
  refresh: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  refreshText: { color: colors.ink, fontWeight: "700" },
  loading: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center" },
  list: { gap: 12, paddingBottom: 32 },
  listHeader: { gap: 12, marginBottom: 12 },
  section: { color: colors.ink, fontSize: 18, fontWeight: "800", marginTop: 4 },
  empty: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  helper: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  search: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  person: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    marginBottom: 12,
    padding: 14,
  },
  personName: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  personSource: { color: colors.muted, fontSize: 12 },
});
