import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type CountStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
};

export function CountStepper({ value, onChange, min = 1 }: CountStepperProps) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        style={[styles.button, value <= min && styles.buttonDisabled]}>
        <ThemedText type="subtitle" style={styles.buttonLabel}>
          −
        </ThemedText>
      </Pressable>
      <ThemedView type="backgroundElement" style={styles.valueBox}>
        <ThemedText type="subtitle">{value}</ThemedText>
      </ThemedView>
      <Pressable onPress={() => onChange(value + 1)} style={styles.button}>
        <ThemedText type="subtitle" style={styles.buttonLabel}>
          +
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  button: {
    backgroundColor: '#3c87f7',
    borderRadius: Spacing.two,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonLabel: {
    color: '#ffffff',
  },
  valueBox: {
    minWidth: 56,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
});
