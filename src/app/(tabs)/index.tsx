import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChipRow, type ChipOption } from '@/components/chip-row';
import { CountStepper } from '@/components/count-stepper';
import { HeaderBirdIcon } from '@/components/header-bird-icon';
import { InfoTooltip } from '@/components/info-tooltip';
import { PrimaryButton } from '@/components/primary-button';
import { ScreenStub } from '@/components/screen-stub';
import { SearchResultRow, SearchSelect, type SearchSelectItem } from '@/components/search-select';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import {
  addObservation,
  findOrCreateLocation,
  findOrCreateSpecies,
  getSettings,
  listLocations,
  listSpecies,
  listSpeciesLastSeen,
} from '@/db';
import type { AppSettings, Location, Species, SpeciesSex, TimeOfDay } from '@/db';
import { formatDateInput, formatTimeInput, parseDateTimeInputs } from '@/lib/format-timestamp';
import { formatSpeciesLabel } from '@/lib/species-label';
import { searchTaxonomy } from '@/lib/taxonomy';
import { deriveTimeOfDay, TIME_OF_DAY_EXPLANATION } from '@/lib/time-of-day';
import { getLocationForZip, type LatLon } from '@/lib/zip-location';

const TIME_OF_DAY_OPTIONS: ChipOption<TimeOfDay>[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'night', label: 'Night' },
];

const SEX_OPTIONS: ChipOption<SpeciesSex>[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

type BaseSpecies = { code: string; commonName: string };

export default function QuickLogScreen() {
  const db = useSQLiteContext();

  const [allSpecies, setAllSpecies] = useState<Species[]>([]);
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [homeLocation, setHomeLocation] = useState<LatLon | null>(null);
  const [lastSeenByCode, setLastSeenByCode] = useState<Map<string, number>>(new Map());

  const [selectedBaseSpecies, setSelectedBaseSpecies] = useState<BaseSpecies | null>(null);
  const [sex, setSex] = useState<SpeciesSex | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  const [count, setCount] = useState(1);
  const [notes, setNotes] = useState('');

  const now = () => new Date();
  const [dateInput, setDateInput] = useState(() => formatDateInput(now()));
  const [timeInput, setTimeInput] = useState(() => formatTimeInput(now()));
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay | null>(() => deriveTimeOfDay(now()));
  const [timeOfDayTouched, setTimeOfDayTouched] = useState(false);
  const [dateTimeError, setDateTimeError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listSpecies(db), listLocations(db), getSettings(db), listSpeciesLastSeen(db)]).then(
      ([species, locations, appSettings, lastSeen]) => {
        setAllSpecies(species);
        setAllLocations(locations);
        setSettings(appSettings);

        const location = appSettings.home_zip ? getLocationForZip(appSettings.home_zip) : null;
        setHomeLocation(location);
        // The initial timeOfDay default was computed before we knew the home
        // location (and so used the fixed-cutoff fallback) - refine it now
        // that solar times are available, as long as the user hasn't already
        // picked something themselves.
        if (!timeOfDayTouched) {
          setTimeOfDay(deriveTimeOfDay(now(), location));
        }

        const codeMap = new Map<string, number>();
        for (const entry of lastSeen) {
          codeMap.set(entry.speciesCode, new Date(entry.lastSeen).getTime());
        }
        setLastSeenByCode(codeMap);
      }
    );
  }, [db]);

  // The species picker works on base species (one entry per eBird code), not
  // per sex row - which variant to log is chosen via the chips below,
  // every time, independent of whatever's already in the species table.
  // Ordered by most recently logged first, so your regulars stay near the top.
  const distinctSpecies: BaseSpecies[] = useMemo(() => {
    const seen = new Map<string, BaseSpecies>();
    for (const entry of allSpecies) {
      if (!seen.has(entry.ebird_species_code)) {
        seen.set(entry.ebird_species_code, {
          code: entry.ebird_species_code,
          commonName: entry.common_name,
        });
      }
    }
    return Array.from(seen.values()).sort((a, b) => {
      const aTime = lastSeenByCode.get(a.code) ?? -Infinity;
      const bTime = lastSeenByCode.get(b.code) ?? -Infinity;
      return bTime - aTime;
    });
  }, [allSpecies, lastSeenByCode]);

  const speciesResults: SearchSelectItem[] = useMemo(() => {
    const q = speciesQuery.trim().toLowerCase();
    return distinctSpecies
      .filter((entry) => !q || entry.commonName.toLowerCase().includes(q))
      .map((entry) => ({ id: entry.code, label: entry.commonName }));
  }, [distinctSpecies, speciesQuery]);

  const speciesTaxonomyFallback: SearchSelectItem[] = useMemo(() => {
    if (!speciesQuery.trim()) return [];
    const existingCodes = new Set(distinctSpecies.map((entry) => entry.code));
    return searchTaxonomy(speciesQuery, 5)
      .filter((entry) => !existingCodes.has(entry.speciesCode))
      .map((entry) => ({ id: entry.speciesCode, label: entry.comName, sublabel: entry.sciName }));
  }, [speciesQuery, distinctSpecies]);

  const locationResults: SearchSelectItem[] = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    return allLocations
      .filter((entry) => !q || entry.name.toLowerCase().includes(q))
      .map((entry) => ({ id: entry.id, label: entry.name }));
  }, [allLocations, locationQuery]);

  const trimmedLocationQuery = locationQuery.trim();
  const showAddNewLocation = trimmedLocationQuery.length > 0 && locationResults.length === 0;

  const pickBaseSpecies = (base: BaseSpecies) => {
    setSelectedBaseSpecies(base);
    setSex(null);
    setSpeciesQuery('');
  };

  const handleSelectSpecies = (item: SearchSelectItem) => {
    const match = distinctSpecies.find((entry) => entry.code === item.id);
    if (match) pickBaseSpecies(match);
  };

  const handleAddSpeciesFromTaxonomy = async (item: SearchSelectItem) => {
    // Reactivates rather than duplicates if this species was previously hidden in Settings.
    const created = await findOrCreateSpecies(db, item.id, item.label, null);
    setAllSpecies((current) => (current.some((entry) => entry.id === created.id) ? current : [...current, created]));
    pickBaseSpecies({ code: item.id, commonName: item.label });
  };

  const handleSelectLocation = (item: SearchSelectItem) => {
    const match = allLocations.find((entry) => entry.id === item.id);
    if (match) setSelectedLocation(match);
    setLocationQuery('');
  };

  const handleAddNewLocation = async () => {
    // Reactivates rather than duplicates if this location was previously hidden in Settings.
    const created = await findOrCreateLocation(db, trimmedLocationQuery);
    setAllLocations((current) =>
      current.some((entry) => entry.id === created.id) ? current : [...current, created]
    );
    setSelectedLocation(created);
    setLocationQuery('');
  };

  const handleTimeInputChange = (text: string) => {
    setTimeInput(text);
    if (!timeOfDayTouched) {
      // A blank time isn't "midnight" for this purpose - it means no time was
      // given at all, so there's nothing to derive a category from.
      if (text.trim() === '') {
        setTimeOfDay(null);
        return;
      }
      const parsed = parseDateTimeInputs(dateInput, text);
      if (parsed) setTimeOfDay(deriveTimeOfDay(parsed, homeLocation));
    }
  };

  const handleTimeOfDayChange = (value: TimeOfDay | null) => {
    // If picking a category that disagrees with whatever exact time is currently
    // entered - or clearing the category outright - the exact time can no longer
    // be trusted to match, so blank it rather than leave a stale/misleading value.
    const parsed = parseDateTimeInputs(dateInput, timeInput);
    const derivedCategory = parsed ? deriveTimeOfDay(parsed, homeLocation) : null;
    const conflicting = value !== null && derivedCategory !== null && value !== derivedCategory;
    if (conflicting || value === null) {
      setTimeInput('');
    }
    setTimeOfDay(value);
    setTimeOfDayTouched(true);
  };

  const handleResetToNow = () => {
    const current = now();
    setDateInput(formatDateInput(current));
    setTimeInput(formatTimeInput(current));
    setTimeOfDayTouched(false);
    setTimeOfDay(deriveTimeOfDay(current, homeLocation));
    setDateTimeError(null);
  };

  const handleSave = async () => {
    if (!selectedBaseSpecies || !selectedLocation) return;

    const parsed = parseDateTimeInputs(dateInput, timeInput);
    if (!parsed) {
      setDateTimeError('Invalid date or time');
      return;
    }

    setSaving(true);
    const species = await findOrCreateSpecies(db, selectedBaseSpecies.code, selectedBaseSpecies.commonName, sex);
    setAllSpecies((current) => (current.some((entry) => entry.id === species.id) ? current : [...current, species]));

    await addObservation(db, {
      speciesId: species.id,
      locationId: selectedLocation.id,
      timestamp: parsed.toISOString(),
      timeOfDay: settings?.time_of_day_tracking ? timeOfDay : null,
      count: settings?.count_tracking ? count : 1,
      notes: notes.trim() || null,
      hasExactTime: timeInput.trim() !== '',
    });
    setSaving(false);
    setLastSeenByCode((current) => {
      const next = new Map(current);
      next.set(selectedBaseSpecies.code, parsed.getTime());
      return next;
    });

    // Reset for the next entry, but keep the location - it's common to log
    // several sightings from the same spot back to back.
    setSelectedBaseSpecies(null);
    setSex(null);
    setSpeciesQuery('');
    setCount(1);
    setNotes('');
    handleResetToNow();
    setStatusMessage('Logged!');
    setTimeout(() => setStatusMessage(null), 2000);
  };

  return (
    <ScreenStub
      title="Quick Log"
      description="Log a sighting in a few taps."
      headerAccessory={<HeaderBirdIcon />}>
      <View style={styles.field}>
        <ThemedText type="smallBold">Species</ThemedText>
        {selectedBaseSpecies ? (
          <SelectedRow
            label={formatSpeciesLabel({ common_name: selectedBaseSpecies.commonName, sex })}
            onChange={() => setSelectedBaseSpecies(null)}
          />
        ) : (
          <SearchSelect
            query={speciesQuery}
            onQueryChange={setSpeciesQuery}
            placeholder="Search your species..."
            results={speciesResults}
            onSelect={handleSelectSpecies}
            requireFocusToShowResults
            footer={
              speciesTaxonomyFallback.length > 0 && (
                <View style={styles.fallback}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Add from eBird:
                  </ThemedText>
                  {speciesTaxonomyFallback.map((item) => (
                    <SearchResultRow key={item.id} item={item} onPress={handleAddSpeciesFromTaxonomy} />
                  ))}
                </View>
              )
            }
          />
        )}
      </View>

      {selectedBaseSpecies && (
        <View style={styles.field}>
          <ThemedText type="smallBold">Sex</ThemedText>
          <ChipRow options={SEX_OPTIONS} value={sex} onChange={setSex} nullable />
        </View>
      )}

      <View style={styles.field}>
        <ThemedText type="smallBold">Location</ThemedText>
        {selectedLocation ? (
          <SelectedRow label={selectedLocation.name} onChange={() => setSelectedLocation(null)} />
        ) : (
          <SearchSelect
            query={locationQuery}
            onQueryChange={setLocationQuery}
            placeholder="Search your locations..."
            results={locationResults}
            onSelect={handleSelectLocation}
            requireFocusToShowResults
            footer={
              showAddNewLocation && (
                <SearchResultRow
                  item={{ id: '__new__', label: `+ Add "${trimmedLocationQuery}"` }}
                  onPress={handleAddNewLocation}
                />
              )
            }
          />
        )}
      </View>

      {settings?.count_tracking && (
        <View style={styles.field}>
          <ThemedText type="smallBold">Count</ThemedText>
          <CountStepper value={count} onChange={setCount} />
        </View>
      )}

      {settings?.time_of_day_tracking && (
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <ThemedText type="smallBold">Time of day</ThemedText>
            <InfoTooltip text={TIME_OF_DAY_EXPLANATION} accessibilityLabel="How time of day is calculated" />
          </View>
          <ChipRow options={TIME_OF_DAY_OPTIONS} value={timeOfDay} onChange={handleTimeOfDayChange} nullable />
        </View>
      )}

      <View style={styles.field}>
        <ThemedText type="smallBold">When</ThemedText>
        <View style={styles.dateTimeRow}>
          <TextField
            style={styles.dateInput}
            value={dateInput}
            onChangeText={setDateInput}
            placeholder="YYYY-MM-DD"
          />
          <TextField
            style={styles.timeInput}
            value={timeInput}
            onChangeText={handleTimeInputChange}
            placeholder="HH:MM"
          />
          <Pressable onPress={handleResetToNow}>
            <ThemedText type="linkPrimary">Now</ThemedText>
          </Pressable>
        </View>
        {dateTimeError && (
          <ThemedText type="small" style={styles.errorText}>
            {dateTimeError}
          </ThemedText>
        )}
      </View>

      <View style={styles.field}>
        <ThemedText type="smallBold">Notes</ThemedText>
        <TextField
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional"
          multiline
          numberOfLines={3}
          style={styles.notesInput}
        />
      </View>

      <View style={styles.saveRow}>
        <PrimaryButton
          label={saving ? 'Logging...' : 'Log Sighting'}
          onPress={handleSave}
          disabled={!selectedBaseSpecies || !selectedLocation || saving}
        />
        {statusMessage && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.statusText}>
            {statusMessage}
          </ThemedText>
        )}
      </View>
    </ScreenStub>
  );
}

function SelectedRow({ label, onChange }: { label: string; onChange: () => void }) {
  return (
    <ThemedView type="backgroundElement" style={styles.selectedRow}>
      <ThemedText>{label}</ThemedText>
      <Pressable onPress={onChange} hitSlop={8}>
        <ThemedText themeColor="textSecondary">Change</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  fallback: {
    gap: Spacing.one,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dateInput: {
    flex: 1.4,
  },
  timeInput: {
    flex: 1,
  },
  errorText: {
    color: '#c0392b',
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  saveRow: {
    paddingTop: Spacing.two,
    gap: Spacing.two,
    alignItems: 'center',
  },
  statusText: {
    fontStyle: 'italic',
  },
});
