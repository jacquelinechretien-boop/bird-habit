import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { axisTickLabel, estimateAxisTrackWidth, type AxisTick } from '@/lib/gantt-data';
import type { SexTimeline } from '@/lib/species-detail-stats';

type SexDotChartProps = {
  timelines: SexTimeline[];
  totalDays: number;
  axisTicks: AxisTick[];
};

const LABEL_WIDTH = 110;
const DOT_SIZE = 6;
const SEX_COLOR: Record<SexTimeline['sex'], string> = {
  male: '#4a90d9',
  female: '#d9488f',
};

/** Dot-per-day timeline for a species' male vs. female sightings, so stretches of one sex or the other read at a glance. */
export function SexDotChart({ timelines, totalDays, axisTicks }: SexDotChartProps) {
  const { width: windowWidth } = useWindowDimensions();
  const trackWidth = estimateAxisTrackWidth(windowWidth, LABEL_WIDTH);

  if (timelines.every((timeline) => timeline.total === 0)) {
    return <ThemedText themeColor="textSecondary">No sex data in this range.</ThemedText>;
  }

  return (
    <View>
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
        <View key={timeline.sex} style={styles.row}>
          <ThemedText numberOfLines={1} style={{ width: LABEL_WIDTH }}>
            {timeline.label} ({timeline.total})
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.track}>
            {timeline.dayIndexes.map((dayIndex) => (
              <View
                key={dayIndex}
                style={[
                  styles.dot,
                  { left: `${(dayIndex / totalDays) * 100}%`, backgroundColor: SEX_COLOR[timeline.sex] },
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
});
