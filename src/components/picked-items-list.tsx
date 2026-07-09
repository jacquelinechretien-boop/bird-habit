import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type PickedItem = { id: string; label: string };

type PickedItemsListProps = {
  items: PickedItem[];
  onRemove: (id: string) => void;
  emptyLabel: string;
};

export function PickedItemsList({ items, onRemove, emptyLabel }: PickedItemsListProps) {
  if (items.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {emptyLabel}
      </ThemedText>
    );
  }

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <ThemedView key={item.id} type="backgroundElement" style={styles.row}>
          <ThemedText style={styles.label}>{item.label}</ThemedText>
          <Pressable onPress={() => onRemove(item.id)} hitSlop={8}>
            <ThemedText themeColor="textSecondary">Remove</ThemedText>
          </Pressable>
        </ThemedView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  label: {
    flexShrink: 1,
  },
});
