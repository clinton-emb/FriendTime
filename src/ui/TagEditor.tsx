import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { addTag } from "../domain/tags";
import { QUICK_TAGS, colors } from "./theme";

type TagEditorProps = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

export function TagEditor({ tags, onChange }: TagEditorProps) {
  const [draft, setDraft] = useState("");

  function commit(value: string) {
    const next = addTag(tags, value);
    if (next.length !== tags.length) onChange(next);
    setDraft("");
  }

  const suggestions = QUICK_TAGS.filter(
    (tag) => !tags.some((existing) => existing.toLowerCase() === tag),
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        {tags.length === 0 ? <Text style={styles.empty}>No tags yet</Text> : null}
        {tags.map((tag) => (
          <Pressable
            key={tag}
            accessibilityRole="button"
            accessibilityLabel={`Remove tag ${tag}`}
            onPress={() => onChange(tags.filter((item) => item !== tag))}
            style={styles.chip}
          >
            <Text style={styles.chipText}>{tag} ×</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={() => commit(draft)}
          placeholder="Add a tag"
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Tag name"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add tag"
          onPress={() => commit(draft)}
          style={styles.add}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
      <View style={styles.chips}>
        {suggestions.map((tag) => (
          <Pressable
            key={tag}
            accessibilityRole="button"
            accessibilityLabel={`Add tag ${tag}`}
            onPress={() => commit(tag)}
            style={styles.suggestion}
          >
            <Text style={styles.suggestionText}>{tag}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  empty: { color: colors.muted, fontSize: 13 },
  chip: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: { color: colors.accent, fontSize: 13, fontWeight: "600" },
  row: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  add: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 10,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  addText: { color: colors.white, fontWeight: "700" },
  suggestion: {
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  suggestionText: { color: colors.muted, fontSize: 13 },
});
