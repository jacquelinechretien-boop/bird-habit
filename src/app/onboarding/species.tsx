import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PickedItemsList } from '@/components/picked-items-list';
import { PrimaryButton } from '@/components/primary-button';
import { ScreenStub } from '@/components/screen-stub';
import { SearchSelect, type SearchSelectItem } from '@/components/search-select';
import { Spacing } from '@/constants/theme';
import { addSpecies, deleteSpecies, listSpecies } from '@/db';
import type { Species } from '@/db';
import { searchTaxonomy } from '@/lib/taxonomy';

export default function SpeciesOnboardingScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const [query, setQuery] = useState('');
  const [species, setSpecies] = useState<Species[]>([]);

  useEffect(() => {
    listSpecies(db).then(setSpecies);
  }, [db]);

  // Onboarding just declares which base species you track - sex is decided
  // per-sighting in Quick Log, not here - so a plain code match is enough to hide
  // an already-added species from search.
  const existingCodes = useMemo(
    () => new Set(species.map((entry) => entry.ebird_species_code)),
    [species]
  );

  const results: SearchSelectItem[] = useMemo(
    () =>
      searchTaxonomy(query, 8)
        .filter((entry) => !existingCodes.has(entry.speciesCode))
        .map((entry) => ({ id: entry.speciesCode, label: entry.comName, sublabel: entry.sciName })),
    [query, existingCodes]
  );

  const handleAdd = async (item: SearchSelectItem) => {
    const created = await addSpecies(db, item.id, item.label);
    setSpecies((current) => [...current, created]);
    setQuery('');
  };

  const handleRemove = async (id: string) => {
    await deleteSpecies(db, id);
    setSpecies((current) => current.filter((entry) => entry.id !== id));
  };

  return (
    <ScreenStub
      title="Pick your species"
      description="Search for the birds you want to track. You can add more any time from the Log page.">
      <SearchSelect
        query={query}
        onQueryChange={setQuery}
        placeholder="Search species..."
        results={results}
        onSelect={handleAdd}
      />

      <PickedItemsList
        items={species.map((entry) => ({ id: entry.id, label: entry.common_name }))}
        onRemove={handleRemove}
        emptyLabel="No species added yet."
      />

      <View style={styles.continueRow}>
        <PrimaryButton
          label={species.length === 0 ? 'Skip for now' : 'Continue'}
          onPress={() => router.push('/onboarding/locations')}
        />
      </View>
    </ScreenStub>
  );
}

const styles = StyleSheet.create({
  continueRow: {
    paddingTop: Spacing.two,
  },
});
