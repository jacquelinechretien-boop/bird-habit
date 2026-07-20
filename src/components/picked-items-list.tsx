import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type PickedItem = { id: string; label: string };

type PickedItemsListProps = {
  items: PickedItem[];
  onRemove: (id: string) => void;
  emptyLabel: string;
  /** Text for the per-row action, e.g. "Add back" when listing hidden items instead of removing active ones. Ignored if `actionIcon` is set. */
  actionLabel?: string;
  /** Renders the action as a small round glyph button (e.g. "×" or "+") instead of text. */
  actionIcon?: string;
};

export function PickedItemsList({ items, onRemove, emptyLabel, actionLabel = 'Remove', actionIcon }: PickedItemsListProps) {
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
            {actionIcon ? (
              <ThemedView type="backgroundSelected" style={styles.iconButton}>
                <ThemedText style={styles.iconGlyph}>{actionIcon}</ThemedText>
              </ThemedView>
            ) : (
              <ThemedText themeColor="textSecondary">{actionLabel}</ThemedText>
            )}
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
  iconButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 17,
  },
});
