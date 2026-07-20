import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChipRow, type ChipOption } from '@/components/chip-row';
import { GanttChart } from '@/components/gantt-chart';
import { HeaderBirdIcon } from '@/components/header-bird-icon';
import { PercentBarList } from '@/components/percent-bar-list';
import { PickedItemsList } from '@/components/picked-items-list';
import { ScreenStub } from '@/components/screen-stub';
import { SearchSelect, type SearchSelectItem } from '@/components/search-select';
import { SpeciesBarChart } from '@/components/species-bar-chart';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getNewestSpeciesCode, listObservationsSince, listSpeciesLastSeen } from '@/db';
import type { ObservationRecord, SpeciesLastSeen, SpeciesSummary } from '@/db';
import {
  buildTimeOfDayBreakdown,
  filterBetween,
  filterOnDay,
  formatHour,
  longestGapSpecies,
  mostActiveHour,
  percentDaysLoggedThisMonth,
  topSpecies,
  weekIndex,
} from '@/lib/dashboard-stats';
import { buildAxisTicks, buildSpeciesTimelines, getRangeSince, type GanttRange } from '@/lib/gantt-data';
import { buildLocationBreakdown } from '@/lib/species-detail-stats';
import { buildSpeciesYearBars } from '@/lib/species-year-bars';

const LOCATION_BAR_COLOR = '#3c87f7';
const TIME_OF_DAY_BAR_COLOR = '#e8783f';

type StatCard = { title: string; description: string };

const GANTT_RANGE_OPTIONS: ChipOption<GanttRange>[] = [
  { value: 'week', label: 'Last week' },
  { value: 'month', label: 'Last month' },
  { value: 'year', label: 'Last year' },
];

const RANGE_LABEL: Record<GanttRange, string> = {
  week: 'last week',
  month: 'last month',
  year: 'last year',
};

// Slightly over a year, so a leap-year "last year" range (which can span 366
// days) never gets clipped by this broader fetch window.
const GANTT_LOOKBACK_DAYS = 366;

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [observations, setObservations] = useState<ObservationRecord[]>([]);
  const [ganttObservations, setGanttObservations] = useState<ObservationRecord[]>([]);
  const [ganttRange, setGanttRange] = useState<GanttRange>('week');
  const [lastSeen, setLastSeen] = useState<SpeciesLastSeen[]>([]);
  const [newestSpecies, setNewestSpecies] = useState<SpeciesSummary | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [speciesFilter, setSpeciesFilter] = useState<SearchSelectItem[]>([]);
  const [speciesFilterQuery, setSpeciesFilterQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      const now = new Date();
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString();
      const ganttSince = new Date(now.getTime() - GANTT_LOOKBACK_DAYS * 24 * 60 * 60 * 1000).toISOString();
      Promise.all([
        listObservationsSince(db, yearStart),
        listObservationsSince(db, ganttSince),
        listSpeciesLastSeen(db),
        getNewestSpeciesCode(db),
      ]).then(([obs, ganttObs, seen, newest]) => {
        setObservations(obs);
        setGanttObservations(ganttObs);
        setLastSeen(seen);
        setNewestSpecies(newest);
        setLoaded(true);
      });
    }, [db])
  );

  const now = useMemo(() => new Date(), []);

  const ganttSince = useMemo(() => getRangeSince(ganttRange, now), [ganttRange, now]);
  const ganttTotalDays = useMemo(
    () => Math.round((now.getTime() - ganttSince.getTime()) / (24 * 60 * 60 * 1000)),
    [now, ganttSince]
  );
  // Location/time-of-day both read from ganttObservations (a 365-day fetch) rather
  // than the calendar-year-bounded `observations`, so a "last year" selection isn't
  // clipped to Jan 1 of the current year. Bounded on both ends (not just >= since)
  // so it can't also sweep in stray future-dated entries.
  const rangeObservations = useMemo(
    () => filterBetween(ganttObservations, ganttSince, now),
    [ganttObservations, ganttSince, now]
  );

  const todaySpecies = useMemo(
    () => topSpecies(filterOnDay(observations, now), Infinity),
    [observations, now]
  );

  const locationBreakdown = useMemo(
    () =>
      buildLocationBreakdown(rangeObservations).map((entry) => ({
        id: entry.locationId,
        label: entry.label,
        count: entry.count,
      })),
    [rangeObservations]
  );
  const timeOfDayBreakdown = useMemo(() => {
    const breakdown = buildTimeOfDayBreakdown(rangeObservations);
    // buildTimeOfDayBreakdown always returns all 4 buckets (even at 0) since it's
    // a fixed set, not a group-by - but an all-zero result should read as "no
    // data" rather than four empty bars.
    if (breakdown.every((entry) => entry.count === 0)) return [];
    return breakdown.map((entry) => ({ id: entry.timeOfDay, label: entry.label, count: entry.count }));
  }, [rangeObservations]);
  const percentLogged = useMemo(() => percentDaysLoggedThisMonth(observations, now), [observations, now]);

  const yearBars = useMemo(() => buildSpeciesYearBars(observations), [observations]);
  const filterIds = useMemo(() => new Set(speciesFilter.map((item) => item.id)), [speciesFilter]);
  const filteredYearBars = useMemo(
    () => (filterIds.size > 0 ? yearBars.filter((bar) => filterIds.has(bar.speciesCode)) : yearBars),
    [yearBars, filterIds]
  );
  // Unlike Quick Log's species dropdown, this filter is repeatable (add several
  // species) rather than resolving to one pick - so results only appear while
  // actively typing, and collapse again once a selection clears the query.
  const yearBarFilterResults: SearchSelectItem[] = useMemo(() => {
    const q = speciesFilterQuery.trim().toLowerCase();
    if (!q) return [];
    return yearBars
      .filter((bar) => !filterIds.has(bar.speciesCode) && bar.label.toLowerCase().includes(q))
      .map((bar) => ({ id: bar.speciesCode, label: bar.label }));
  }, [yearBars, filterIds, speciesFilterQuery]);

  const statCard: StatCard | null = useMemo(() => {
    const candidates: StatCard[] = [];

    const gap = longestGapSpecies(lastSeen, now);
    if (gap) {
      candidates.push({
        title: "Longest gap",
        description: `You haven't seen a ${gap.label} in ${gap.days} day${gap.days === 1 ? '' : 's'}.`,
      });
    }

    // observations only goes back to Jan 1 of this year (see the fetch above),
    // so this is a this-year stat, not all-time - the title says so to match.
    const hour = mostActiveHour(observations);
    if (hour !== null) {
      candidates.push({
        title: 'Most active hour (this year)',
        description: `You log the most sightings around ${formatHour(hour)}.`,
      });
    }

    if (newestSpecies) {
      candidates.push({
        title: 'Newest species',
        description: `${newestSpecies.common_name} was your latest addition.`,
      });
    }

    if (candidates.length === 0) return null;
    return candidates[weekIndex(now) % candidates.length];
  }, [lastSeen, observations, newestSpecies, now]);

  const ganttTimelines = useMemo(
    () => buildSpeciesTimelines(ganttObservations, ganttSince, ganttTotalDays),
    [ganttObservations, ganttSince, ganttTotalDays]
  );
  const ganttAxisTicks = useMemo(
    () => buildAxisTicks(ganttRange, ganttSince, ganttTotalDays),
    [ganttRange, ganttSince, ganttTotalDays]
  );

  return (
    <ScreenStub
      title="Dashboard"
      description="Your backyard birding stats."
      headerAccessory={<HeaderBirdIcon />}>
      <Section title="Birds I've seen today">
        {loaded && todaySpecies.length === 0 ? (
          <ThemedText themeColor="textSecondary">No sightings logged yet today.</ThemedText>
        ) : (
          <View style={styles.todayList}>
            {todaySpecies.map((entry) => (
              <Pressable key={entry.speciesCode} onPress={() => router.push(`/species/${entry.speciesCode}`)}>
                <ThemedView type="backgroundElement" style={styles.todayRow}>
                  <ThemedText style={styles.rowLabel}>{entry.label}</ThemedText>
                  <ThemedText type="smallBold">
                    {entry.total} sighting{entry.total === 1 ? '' : 's'}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            ))}
          </View>
        )}
      </Section>

      <Section title="Sightings timeline">
        <ChipRow options={GANTT_RANGE_OPTIONS} value={ganttRange} onChange={(value) => value && setGanttRange(value)} />
        <GanttChart timelines={ganttTimelines} totalDays={ganttTotalDays} axisTicks={ganttAxisTicks} />
      </Section>

      <Section title={`Sightings by location (${RANGE_LABEL[ganttRange]})`}>
        <PercentBarList
          items={locationBreakdown}
          emptyLabel="No sightings in this range."
          color={LOCATION_BAR_COLOR}
        />
      </Section>

      <Section title={`Time of day (${RANGE_LABEL[ganttRange]})`}>
        <PercentBarList
          items={timeOfDayBreakdown}
          emptyLabel="No time-of-day data in this range."
          color={TIME_OF_DAY_BAR_COLOR}
        />
      </Section>

      <Section title="Sightings this year" large>
        <SpeciesBarChart bars={filteredYearBars} />
        <SearchSelect
          query={speciesFilterQuery}
          onQueryChange={setSpeciesFilterQuery}
          placeholder="Filter to specific species..."
          results={yearBarFilterResults}
          onSelect={(item) => {
            setSpeciesFilter((current) => [...current, item]);
            setSpeciesFilterQuery('');
          }}
        />
        {speciesFilter.length > 0 && (
          <PickedItemsList
            items={speciesFilter}
            onRemove={(id) => setSpeciesFilter((current) => current.filter((item) => item.id !== id))}
            emptyLabel=""
          />
        )}
      </Section>

      <Section title="Days logged this month">
        {loaded && observations.length === 0 ? (
          <ThemedText themeColor="textSecondary">No sightings yet this month.</ThemedText>
        ) : (
          <ThemedText type="title" style={styles.percentValue}>
            {percentLogged}%
          </ThemedText>
        )}
      </Section>

      {statCard && (
        <Section title={statCard.title}>
          <ThemedText>{statCard.description}</ThemedText>
        </Section>
      )}
    </ScreenStub>
  );
}

function Section({
  title,
  large,
  children,
}: {
  title: string;
  /** Renders the title larger, for a section that should stand out from the rest. */
  large?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" style={large && styles.largeSectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  largeSectionTitle: {
    fontSize: 20,
    lineHeight: 26,
  },
  percentValue: {
    fontSize: 36,
    lineHeight: 40,
  },
  todayList: {
    gap: Spacing.one,
  },
  todayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  rowLabel: {
    flexShrink: 1,
    marginRight: Spacing.two,
  },
});
