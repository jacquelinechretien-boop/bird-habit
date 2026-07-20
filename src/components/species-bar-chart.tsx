import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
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
import { MONTH_COLORS, MONTH_LABELS, type MonthSexBreakdown, type SpeciesYearBar } from '@/lib/species-year-bars';

type SpeciesBarChartProps = {
  bars: SpeciesYearBar[];
};

const BAR_WIDTH = 28;
const BAR_COLUMN_WIDTH = 36;
const COLUMN_GAP = Spacing.half;
const MAX_BAR_HEIGHT = 160;
const LABEL_WIDTH = 220;
const LABEL_AREA_HEIGHT = 170;
const Y_AXIS_WIDTH = 32;
const TOOLTIP_WIDTH = 160;

type Tooltip = {
  label: string;
  month: string;
  days: number;
  sexBreakdown: MonthSexBreakdown | null;
  x: number;
  y: number;
};

export function SpeciesBarChart({ bars }: SpeciesBarChartProps) {
  const router = useRouter();
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const containerRef = useRef<View>(null);

  if (bars.length === 0) {
    return <ThemedText themeColor="textSecondary">No sightings yet this year.</ThemedText>;
  }

  const maxTotal = Math.max(...bars.map((bar) => bar.total), 1);
  const { max: axisMax, ticks } = computeNiceScale(maxTotal);

  const showTooltip = (
    event: NativeSyntheticEvent<NativeMouseEvent> | GestureResponderEvent,
    label: string,
    month: string,
    days: number,
    sexBreakdown: MonthSexBreakdown | null
  ) => {
    const point = getClientPoint(event);
    const rect = (containerRef.current as unknown as HTMLElement | null)?.getBoundingClientRect?.();
    if (!point || !rect) {
      setTooltip({ label, month, days, sexBreakdown, x: 0, y: 0 });
      return;
    }
    const x = Math.min(point.x - rect.left + 12, Math.max(rect.width - TOOLTIP_WIDTH, 0));
    const y = Math.max(point.y - rect.top - 48, 0);
    setTooltip({ label, month, days, sexBreakdown, x, y });
  };

  return (
    <View ref={containerRef} style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        Tap or hover a segment for details
      </ThemedText>

      {tooltip && (
        <ThemedView
          type="backgroundElement"
          pointerEvents="none"
          style={[styles.tooltip, { left: tooltip.x, top: tooltip.y }]}>
          <ThemedText type="smallBold">
            {tooltip.label} · {tooltip.month}
          </ThemedText>
          {tooltip.sexBreakdown ? (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                Total: {tooltip.days}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Male: {tooltip.sexBreakdown.male}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Female: {tooltip.sexBreakdown.female}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Both: {tooltip.sexBreakdown.both}
              </ThemedText>
            </>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {tooltip.days} day{tooltip.days === 1 ? '' : 's'}
            </ThemedText>
          )}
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

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={styles.plotArea}>
            {ticks.map((tick) => (
              <View
                key={tick}
                style={[
                  styles.gridline,
                  // plotArea's height includes the label area below the bars, so
                  // anchoring from the bottom would land inside that label space -
                  // top is measured from the same edge the bar area actually starts at.
                  { top: MAX_BAR_HEIGHT - (tick / axisMax) * MAX_BAR_HEIGHT },
                ]}
              />
            ))}

            <View style={styles.chartRow}>
              {bars.map((bar) => (
                <View key={bar.speciesCode} style={styles.barColumn}>
                  <View style={styles.barTrack}>
                    {bar.monthDays.map((days, month) =>
                      days === 0 ? null : (
                        <Pressable
                          key={month}
                          onHoverIn={(event) =>
                            showTooltip(
                              event,
                              bar.label,
                              MONTH_LABELS[month],
                              days,
                              bar.hasSexData ? bar.monthSexBreakdown[month] : null
                            )
                          }
                          onHoverOut={() => setTooltip(null)}
                          onPress={(event) => {
                            if (tooltip?.label === bar.label && tooltip.month === MONTH_LABELS[month]) {
                              setTooltip(null);
                            } else {
                              showTooltip(
                                event,
                                bar.label,
                                MONTH_LABELS[month],
                                days,
                                bar.hasSexData ? bar.monthSexBreakdown[month] : null
                              );
                            }
                          }}
                          style={[
                            styles.segment,
                            {
                              height: Math.max(2, (days / axisMax) * MAX_BAR_HEIGHT),
                              backgroundColor: MONTH_COLORS[month],
                            },
                          ]}
                        />
                      )
                    )}
                  </View>
                </View>
              ))}
            </View>

            {/* Rendered as one pass after all bars (not nested per-column) so every
                label paints - and receives clicks - above every column's bars, even
                though a rotated label can visually sweep across several columns to
                its right now that they're packed tightly. */}
            <View style={styles.labelsOverlay} pointerEvents="box-none">
              {bars.map((bar, index) => (
                <View
                  key={bar.speciesCode}
                  style={[styles.labelArea, { left: index * (BAR_COLUMN_WIDTH + COLUMN_GAP) }]}>
                  <Pressable
                    onPress={() => router.push(`/species/${bar.speciesCode}`)}
                    style={styles.barLabel}>
                    <ThemedText type="small">{bar.label}</ThemedText>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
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
    position: 'relative',
    // Bars no longer carry their labels in-flow (see labelsOverlay), so this
    // reserves the same vertical space the label area used to occupy.
    minHeight: MAX_BAR_HEIGHT + LABEL_AREA_HEIGHT,
  },
  gridline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: COLUMN_GAP,
    overflow: 'visible',
    // The last bar's rotated label extends down-and-right from its anchor - without
    // this, the scroll container's own edge would clip it.
    paddingRight: LABEL_WIDTH * 0.71,
  },
  barColumn: {
    width: BAR_COLUMN_WIDTH,
    alignItems: 'center',
  },
  barTrack: {
    width: BAR_WIDTH,
    height: MAX_BAR_HEIGHT,
    flexDirection: 'column-reverse',
    justifyContent: 'flex-start',
  },
  segment: {
    width: BAR_WIDTH,
  },
  // Absolutely positioned over the whole chart (not clipped to chartRow's flow),
  // and rendered as one pass after all bars so every label's stacking order beats
  // every column's bars - see the comment above where this is rendered.
  labelsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  labelArea: {
    position: 'absolute',
    top: MAX_BAR_HEIGHT,
    width: BAR_COLUMN_WIDTH,
    height: LABEL_AREA_HEIGHT,
    alignItems: 'center',
    overflow: 'visible',
  },
  barLabel: {
    position: 'absolute',
    top: Spacing.one,
    left: BAR_COLUMN_WIDTH / 2 - 4,
    width: LABEL_WIDTH,
    // Anchored at its first character (top-left) so the label starts right at the
    // 0-line near its bar, reading down-and-right from there - rotating the other
    // way (positive, not negative) keeps that reading direction under the axis
    // instead of swinging up into the bars.
    transform: [{ rotate: '45deg' }],
    transformOrigin: 'left top',
  },
});
