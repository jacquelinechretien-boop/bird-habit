import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { MonthlyTrendChart } from '@/components/monthly-trend-chart';
import { PercentBarList } from '@/components/percent-bar-list';
import { ScreenStub } from '@/components/screen-stub';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getSpeciesByCode, listObservationsForSpeciesCode } from '@/db';
import type { ObservationRecord, SpeciesSummary } from '@/db';
import { buildLocationBreakdown, buildSexBreakdown } from '@/lib/species-detail-stats';
import { buildSpeciesYearBars } from '@/lib/species-year-bars';
import { getTaxonomyEntry } from '@/lib/taxonomy';

const LOCATION_BAR_COLOR = '#3c87f7';
const SEX_BAR_COLOR = '#8e5fc9';

export default function SpeciesDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const db = useSQLiteContext();
  const [species, setSpecies] = useState<SpeciesSummary | null>(null);
  const [observations, setObservations] = useState<ObservationRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!code) return;
      Promise.all([getSpeciesByCode(db, code), listObservationsForSpeciesCode(db, code)]).then(
        ([sp, obs]) => {
          setSpecies(sp);
          setObservations(obs);
          setLoaded(true);
        }
      );
    }, [db, code])
  );

  const monthDays = useMemo(() => {
    const now = new Date();
    const yearStart = new Date(now.getFullYear(), 0, 1).getTime();
    const thisYear = observations.filter((obs) => new Date(obs.timestamp).getTime() >= yearStart);
    const [bar] = buildSpeciesYearBars(thisYear);
    return bar?.monthDays ?? new Array(12).fill(0);
  }, [observations]);

  const locationBreakdown = useMemo(
    () =>
      buildLocationBreakdown(observations).map((entry) => ({
        id: entry.locationId,
        label: entry.label,
        count: entry.count,
      })),
    [observations]
  );

  const sexBreakdown = useMemo(
    () => buildSexBreakdown(observations).map((entry) => ({ id: entry.sex, label: entry.label, count: entry.count })),
    [observations]
  );

  const notes = useMemo(
    () => observations.filter((obs) => obs.notes && obs.notes.trim().length > 0),
    [observations]
  );

  const title = species ? species.common_name : loaded ? 'Species not found' : 'Loading...';
  const scientificName = code ? getTaxonomyEntry(code)?.sciName : undefined;
  const sightingsSummary = `${observations.length} sighting${observations.length === 1 ? '' : 's'} total`;

  const ebirdLink = code && (
    <Pressable onPress={() => Linking.openURL(`https://ebird.org/species/${code}`)}>
      <ThemedText type="linkPrimary">View on eBird &rsaquo;</ThemedText>
    </Pressable>
  );

  return (
    <ScreenStub title={title} subtitle={scientificName} subtitleAction={ebirdLink} description={sightingsSummary}>
      <Section title="Trend this year">
        <MonthlyTrendChart monthDays={monthDays} />
      </Section>

      {sexBreakdown.length > 0 && (
        <Section title="By sex">
          <PercentBarList items={sexBreakdown} emptyLabel="No sex data yet." color={SEX_BAR_COLOR} />
        </Section>
      )}

      <Section title="By location">
        <PercentBarList items={locationBreakdown} emptyLabel="No sightings yet." color={LOCATION_BAR_COLOR} />
      </Section>

      <Section title="Notes">
        {notes.length === 0 ? (
          <ThemedText themeColor="textSecondary">No notes recorded yet.</ThemedText>
        ) : (
          <View style={styles.list}>
            {notes.map((obs) => (
              <ThemedView key={obs.id} type="backgroundElement" style={styles.noteRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  {new Date(obs.timestamp).toLocaleDateString()} - {obs.location_name}
                </ThemedText>
                <ThemedText>{obs.notes}</ThemedText>
              </ThemedView>
            ))}
          </View>
        )}
      </Section>
    </ScreenStub>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.two,
  },
  list: {
    gap: Spacing.one,
  },
  noteRow: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.half,
  },
});
