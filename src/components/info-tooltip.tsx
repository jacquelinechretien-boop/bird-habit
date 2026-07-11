import { useState } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A small "i" badge that opens a modal with a short explanation on tap - for briefly justifying a non-obvious setting inline. */
export function InfoTooltip({ text, accessibilityLabel = 'More info' }: { text: string; accessibilityLabel?: string }) {
  const [visible, setVisible] = useState(false);
  const theme = useTheme();

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        hitSlop={8}
        style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.badgeLabel}>
          i
        </ThemedText>
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)}>
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText style={styles.text}>{text}</ThemedText>
            <PrimaryButton label="Got it" onPress={() => setVisible(false)} />
          </ThemedView>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
  },
  card: {
    borderRadius: Spacing.three,
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: 360,
  },
  text: {
    lineHeight: 22,
  },
});
