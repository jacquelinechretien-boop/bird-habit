import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type PercentBarItem = { id: string; label: string; count: number };

type PercentBarListProps = {
  items: PercentBarItem[];
  emptyLabel: string;
  color: string;
};

/** Horizontal bar per item, filled proportional to the largest count (= 100%), with the label/count set inside the bar for a compact list. */
export function PercentBarList({ items, emptyLabel, color }: PercentBarListProps) {
  if (items.length === 0) {
    return <ThemedText themeColor="textSecondary">{emptyLabel}</ThemedText>;
  }

  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <ThemedView key={item.id} type="backgroundElement" style={styles.track}>
          <View
            style={[
              styles.fill,
              // minWidth keeps a sliver visible for tiny-but-nonzero counts, without
              // inflating the fill width itself - the bar stays true to its real
              // percentage rather than padded out to match the label's width.
              { width: `${(item.count / max) * 100}%`, backgroundColor: color },
              item.count > 0 && styles.fillMinWidth,
            ]}
          />
          <View style={styles.labelRow}>
            <ThemedText style={styles.label} numberOfLines={1}>
              {item.label}
            </ThemedText>
            <ThemedText themeColor="textSecondary">{item.count}</ThemedText>
          </View>
        </ThemedView>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  track: {
    position: 'relative',
    height: 36,
    borderRadius: Spacing.two,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    opacity: 0.45,
  },
  fillMinWidth: {
    minWidth: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
  },
  label: {
    flexShrink: 1,
    marginRight: Spacing.two,
  },
});
