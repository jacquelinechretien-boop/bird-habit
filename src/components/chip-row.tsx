import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type ChipOption<T extends string> = { value: T; label: string };

type ChipRowProps<T extends string> = {
  options: ChipOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  /** If true, tapping the already-selected chip deselects it back to null. */
  nullable?: boolean;
};

export function ChipRow<T extends string>({ options, value, onChange, nullable }: ChipRowProps<T>) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(selected && nullable ? null : option.value)}>
            {selected ? (
              <View style={[styles.chip, styles.chipSelected]}>
                <ThemedText style={styles.chipSelectedLabel}>{option.label}</ThemedText>
              </View>
            ) : (
              <ThemedView type="backgroundElement" style={styles.chip}>
                <ThemedText>{option.label}</ThemedText>
              </ThemedView>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chip: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  chipSelected: {
    backgroundColor: '#3c87f7',
  },
  chipSelectedLabel: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
