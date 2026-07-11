import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type ScreenStubProps = {
  title: string;
  /** Optional italic line right under the title, e.g. a scientific name. */
  subtitle?: string;
  /** Optional inline action rendered next to the subtitle, e.g. a "View on eBird" link. */
  subtitleAction?: ReactNode;
  description: string;
  /** Optional decoration rendered to the right of the title/description block, e.g. a small icon. */
  headerAccessory?: ReactNode;
  children?: ReactNode;
};

/** Shared layout for onboarding/tab screens: fixed header, scrollable body (content can outgrow one page). */
export function ScreenStub({
  title,
  subtitle,
  subtitleAction,
  description,
  headerAccessory,
  children,
}: ScreenStubProps) {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <ThemedText type="title" style={styles.title}>
              {title}
            </ThemedText>
            {(subtitle || subtitleAction) && (
              <View style={styles.subtitleRow}>
                {subtitle && (
                  <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
                    {subtitle}
                  </ThemedText>
                )}
                {subtitleAction}
              </View>
            )}
            <ThemedText type="default" themeColor="textSecondary" style={styles.description}>
              {description}
            </ThemedText>
          </View>
          {headerAccessory}
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
  },
  subtitleRow: {
    marginTop: Spacing.half,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  subtitle: {
    fontStyle: 'italic',
  },
  description: {
    marginTop: Spacing.two,
  },
  scrollContent: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
  },
});
