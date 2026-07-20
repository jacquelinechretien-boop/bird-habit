import { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type NativeSyntheticEvent,
  type NativeMouseEvent,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getClientPoint } from '@/lib/chart-pointer';
import { computeNiceScale } from '@/lib/nice-scale';
import { MONTH_COLORS, MONTH_LABELS } from '@/lib/species-year-bars';

type MonthlyTrendChartProps = {
  /** 12 entries, index 0 = January. */
  monthDays: number[];
};

const BAR_WIDTH = 20;
const MAX_BAR_HEIGHT = 140;
const Y_AXIS_WIDTH = 32;
const TOOLTIP_WIDTH = 140;

type Tooltip = { month: string; days: number; x: number; y: number };

export function MonthlyTrendChart({ monthDays }: MonthlyTrendChartProps) {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const containerRef = useRef<View>(null);

  const total = monthDays.reduce((sum, days) => sum + days, 0);
  if (total === 0) {
    return <ThemedText themeColor="textSecondary">No sightings yet this year.</ThemedText>;
  }

  const maxValue = Math.max(...monthDays, 1);
  const { max: axisMax, ticks } = computeNiceScale(maxValue);

  const showTooltip = (
    event: NativeSyntheticEvent<NativeMouseEvent> | GestureResponderEvent,
    month: string,
    days: number
  ) => {
    const point = getClientPoint(event);
    const rect = (containerRef.current as unknown as HTMLElement | null)?.getBoundingClientRect?.();
    if (!point || !rect) {
      setTooltip({ month, days, x: 0, y: 0 });
      return;
    }
    const x = Math.min(point.x - rect.left + 12, Math.max(rect.width - TOOLTIP_WIDTH, 0));
    const y = Math.max(point.y - rect.top - 48, 0);
    setTooltip({ month, days, x, y });
  };

  return (
    <View ref={containerRef} style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        Tap or hover a bar for details
      </ThemedText>

      {tooltip && (
        <ThemedView
          type="backgroundElement"
          pointerEvents="none"
          style={[styles.tooltip, { left: tooltip.x, top: tooltip.y }]}>
          <ThemedText type="smallBold">{tooltip.month}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {tooltip.days} day{tooltip.days === 1 ? '' : 's'}
          </ThemedText>
        </ThemedView>
      )}

      <View style={styles.chartArea}>
        <View style={styles.yAxis}>
          {ticks.map((tick) => (
            <ThemedText
              key={tick}
              type="small"
              themeColor="textSecondary"
              style={[styles.yAxisLabel, { bottom: (tick / axisMax) * MAX_BAR_HEIGHT - 7 }]}>
              {tick}
            </ThemedText>
          ))}
        </View>

        <View style={styles.plotArea}>
          {ticks.map((tick) => (
            <View
              key={tick}
              style={[styles.gridline, { top: MAX_BAR_HEIGHT - (tick / axisMax) * MAX_BAR_HEIGHT }]}
            />
          ))}

          <View style={styles.barsRow}>
            {MONTH_LABELS.map((label, month) => (
              <View key={label} style={styles.barColumn}>
                <Pressable
                  onHoverIn={(event) => showTooltip(event, label, monthDays[month])}
                  onHoverOut={() => setTooltip(null)}
                  onPress={(event) => {
                    if (tooltip?.month === label) {
                      setTooltip(null);
                    } else {
                      showTooltip(event, label, monthDays[month]);
                    }
                  }}
                  style={[
                    styles.bar,
                    {
                      height: Math.max(2, (monthDays[month] / axisMax) * MAX_BAR_HEIGHT),
                      backgroundColor: MONTH_COLORS[month],
                    },
                  ]}
                />
                <ThemedText type="small" themeColor="textSecondary" style={styles.monthLabel}>
                  {label}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  tooltip: {
    position: 'absolute',
    zIndex: 10,
    width: TOOLTIP_WIDTH,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  chartArea: {
    flexDirection: 'row',
    marginTop: Spacing.three,
  },
  yAxis: {
    width: Y_AXIS_WIDTH,
    height: MAX_BAR_HEIGHT,
  },
  yAxisLabel: {
    position: 'absolute',
    right: Spacing.one,
  },
  plotArea: {
    flex: 1,
    position: 'relative',
  },
  gridline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  barColumn: {
    alignItems: 'center',
  },
  bar: {
    width: BAR_WIDTH,
    borderRadius: 3,
  },
  monthLabel: {
    marginTop: Spacing.one,
  },
});
