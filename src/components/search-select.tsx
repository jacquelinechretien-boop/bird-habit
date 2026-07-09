import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TextField } from '@/components/text-field';
import { Spacing } from '@/constants/theme';

export type SearchSelectItem = { id: string; label: string; sublabel?: string };

export function SearchResultRow({
  item,
  onPress,
}: {
  item: SearchSelectItem;
  onPress: (item: SearchSelectItem) => void;
}) {
  return (
    <Pressable onPress={() => onPress(item)}>
      <ThemedView type="backgroundElement" style={styles.resultRow}>
        <ThemedText>{item.label}</ThemedText>
        {item.sublabel && (
          <ThemedText type="small" themeColor="textSecondary">
            {item.sublabel}
          </ThemedText>
        )}
      </ThemedView>
    </Pressable>
  );
}

type SearchSelectProps = {
  query: string;
  onQueryChange: (text: string) => void;
  placeholder: string;
  results: SearchSelectItem[];
  onSelect: (item: SearchSelectItem) => void;
  footer?: ReactNode;
  /** When true, results (and footer) stay hidden until the field is tapped/focused - for long lists that shouldn't dump everything on screen upfront. */
  requireFocusToShowResults?: boolean;
};

/** Search input + tappable result rows. Shared by any "search and pick one" flow. */
export function SearchSelect({
  query,
  onQueryChange,
  placeholder,
  results,
  onSelect,
  footer,
  requireFocusToShowResults,
}: SearchSelectProps) {
  const [focused, setFocused] = useState(false);
  const showResults = requireFocusToShowResults ? focused : true;

  return (
    <View style={styles.container}>
      <TextField
        value={query}
        onChangeText={onQueryChange}
        placeholder={placeholder}
        onFocus={requireFocusToShowResults ? () => setFocused(true) : undefined}
      />

      {showResults && results.length > 0 && (
        <View style={styles.results}>
          {results.map((item) => (
            <SearchResultRow key={item.id} item={item} onPress={onSelect} />
          ))}
        </View>
      )}

      {showResults && footer}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  results: {
    gap: Spacing.one,
  },
  resultRow: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
