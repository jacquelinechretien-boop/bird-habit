import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { axisTickLabel, estimateAxisTrackWidth, type AxisTick, type SpeciesTimeline } from '@/lib/gantt-data';

type GanttChartProps = {
  timelines: SpeciesTimeline[];
  totalDays: number;
  axisTicks: AxisTick[];
};

const LABEL_WIDTH = 190;
const DOT_SIZE = 6;
const CONFIRMED_COLOR = '#3c87f7';
const AUDIO_ONLY_COLOR = '#e0b400';

export function GanttChart({ timelines, totalDays, axisTicks }: GanttChartProps) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const trackWidth = estimateAxisTrackWidth(windowWidth, LABEL_WIDTH);

  if (timelines.length === 0) {
    return (
      <ThemedText themeColor="textSecondary">No sightings in this range.</ThemedText>
    );
  }

  return (
    <View>
      <View style={styles.legendRow}>
        <View style={[styles.legendDot, { backgroundColor: CONFIRMED_COLOR }]} />
        <ThemedText type="small" themeColor="textSecondary">
          Confirmed
        </ThemedText>
        <View style={[styles.legendDot, styles.legendDotSpaced, { backgroundColor: AUDIO_ONLY_COLOR }]} />
        <ThemedText type="small" themeColor="textSecondary">
          Heard only
        </ThemedText>
      </View>

      <View style={styles.row}>
        <View style={{ width: LABEL_WIDTH }} />
        <View style={styles.axisTrack}>
          {axisTicks.map((tick) => (
            <ThemedText
              key={tick.dayIndex}
              type="small"
              themeColor="textSecondary"
              style={[styles.axisLabel, { left: `${(tick.dayIndex / totalDays) * 100}%` }]}>
              {axisTickLabel(tick, trackWidth, axisTicks.length)}
            </ThemedText>
          ))}
        </View>
      </View>

      {timelines.map((timeline) => (
        <View key={timeline.speciesCode} style={styles.row}>
          <Pressable onPress={() => router.push(`/species/${timeline.speciesCode}`)} style={{ width: LABEL_WIDTH }}>
            <ThemedText numberOfLines={1}>{timeline.label}</ThemedText>
          </Pressable>
          <ThemedView type="backgroundElement" style={styles.track}>
            {timeline.days.map((day) => (
              <View
                key={day.dayIndex}
                style={[
                  styles.dot,
                  { left: `${(day.dayIndex / totalDays) * 100}%` },
                  { backgroundColor: day.audioOnly ? AUDIO_ONLY_COLOR : CONFIRMED_COLOR },
                ]}
              />
            ))}
          </ThemedView>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    gap: Spacing.two,
  },
  axisTrack: {
    flex: 1,
    height: 16,
    position: 'relative',
  },
  axisLabel: {
    position: 'absolute',
    top: 0,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 3,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    marginLeft: -DOT_SIZE / 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.one,
  },
  legendDot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  legendDotSpaced: {
    marginLeft: Spacing.two,
  },
});
