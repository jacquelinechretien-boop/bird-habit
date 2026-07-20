import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { HeaderBirdIcon } from '@/components/header-bird-icon';
import { InfoTooltip } from '@/components/info-tooltip';
import { PickedItemsList, type PickedItem } from '@/components/picked-items-list';
import { ScreenStub } from '@/components/screen-stub';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import {
  getSettings,
  listAllLocations,
  listAllSpecies,
  setCountTracking,
  setDefaultScreen,
  setHomeZip,
  setLocationActive,
  setSpeciesActive,
  setTimeOfDayTracking,
} from '@/db';
import type { AppSettings, DefaultScreen, Location, Species } from '@/db';
import { formatSpeciesLabel } from '@/lib/species-label';
import { TIME_OF_DAY_EXPLANATION } from '@/lib/time-of-day';
import { getLocationForZip } from '@/lib/zip-location';

const DEFAULT_SCREEN_OPTIONS: { value: DefaultScreen; label: string }[] = [
  { value: 'log', label: 'Quick Log' },
  { value: 'dashboard', label: 'Dashboard' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [zipInput, setZipInput] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [species, setSpecies] = useState<Species[]>([]);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getSettings(db), listAllLocations(db), listAllSpecies(db)]).then(
        ([appSettings, allLocations, allSpecies]) => {
          setSettings(appSettings);
          setZipInput(appSettings.home_zip ?? '');
          setLocations(allLocations);
          setSpecies(allSpecies);
        }
      );
    }, [db])
  );

  const handleToggleTimeOfDay = async (enabled: boolean) => {
    setSettings((current) => (current ? { ...current, time_of_day_tracking: enabled } : current));
    await setTimeOfDayTracking(db, enabled);
  };

  const handleToggleCountTracking = async (enabled: boolean) => {
    setSettings((current) => (current ? { ...current, count_tracking: enabled } : current));
    await setCountTracking(db, enabled);
  };

  const handleChangeDefaultScreen = async (value: DefaultScreen | null) => {
    if (!value) return;
    setSettings((current) => (current ? { ...current, default_screen: value } : current));
    await setDefaultScreen(db, value);
  };

  const handleZipChange = async (text: string) => {
    const digitsOnly = text.replace(/[^0-9]/g, '').slice(0, 5);
    setZipInput(digitsOnly);
    if (digitsOnly.length === 0) {
      setSettings((current) => (current ? { ...current, home_zip: null } : current));
      await setHomeZip(db, null);
      return;
    }
    if (digitsOnly.length === 5) {
      setSettings((current) => (current ? { ...current, home_zip: digitsOnly } : current));
      await setHomeZip(db, digitsOnly);
    }
  };

  const zipRecognized = zipInput.length < 5 || getLocationForZip(zipInput) !== null;

  const handleRemoveLocation = async (id: string) => {
    setLocations((current) => current.map((entry) => (entry.id === id ? { ...entry, active: false } : entry)));
    await setLocationActive(db, id, false);
  };

  const handleAddBackLocation = async (id: string) => {
    setLocations((current) => current.map((entry) => (entry.id === id ? { ...entry, active: true } : entry)));
    await setLocationActive(db, id, true);
  };

  const handleRemoveSpecies = async (id: string) => {
    setSpecies((current) => current.map((entry) => (entry.id === id ? { ...entry, active: false } : entry)));
    await setSpeciesActive(db, id, false);
  };

  const handleAddBackSpecies = async (id: string) => {
    setSpecies((current) => current.map((entry) => (entry.id === id ? { ...entry, active: true } : entry)));
    await setSpeciesActive(db, id, true);
  };

  const activeLocations = locations.filter((entry) => entry.active);
  const hiddenLocations = locations.filter((entry) => !entry.active);
  const activeSpecies = species.filter((entry) => entry.active);
  const hiddenSpecies = species.filter((entry) => !entry.active);

  return (
    <ScreenStub
      title="Settings"
      description="Manage your preferences."
      headerAccessory={<HeaderBirdIcon />}>
      <Section title="Default screen">
        <ThemedText themeColor="textSecondary" style={styles.helperText}>
          Choose which screen opens when you launch the app.
        </ThemedText>
        <ChipRow
          options={DEFAULT_SCREEN_OPTIONS}
          value={settings?.default_screen ?? 'log'}
          onChange={handleChangeDefaultScreen}
        />
      </Section>

      <Section title="Quick Log options">
        <View style={styles.list}>
          <ThemedView type="backgroundElement" style={styles.row}>
            <ThemedText style={styles.rowLabel}>Track time of day (morning / afternoon / evening / night)</ThemedText>
            <Switch value={settings?.time_of_day_tracking ?? false} onValueChange={handleToggleTimeOfDay} />
          </ThemedView>
          <ThemedView type="backgroundElement" style={styles.row}>
            <ThemedText style={styles.rowLabel}>Track number of individuals</ThemedText>
            <Switch value={settings?.count_tracking ?? false} onValueChange={handleToggleCountTracking} />
          </ThemedView>
        </View>
      </Section>

      <Section
        title="Home ZIP code"
        titleAction={<InfoTooltip text={TIME_OF_DAY_EXPLANATION} accessibilityLabel="How time of day is calculated" />}>
        <ThemedText themeColor="textSecondary" style={styles.helperText}>
          Used for sunrise/sunset-based time-of-day cutoffs.
        </ThemedText>
        <TextField
          value={zipInput}
          onChangeText={handleZipChange}
          placeholder="Home ZIP code"
          keyboardType="number-pad"
          maxLength={5}
        />
        {!zipRecognized && (
          <ThemedText type="small" style={styles.errorText}>
            ZIP code not recognized - falling back to fixed time cutoffs.
          </ThemedText>
        )}
      </Section>

      <HideableItemsSection
        title="Locations shown in Log dropdown"
        activeItems={activeLocations.map((entry) => ({ id: entry.id, label: entry.name }))}
        hiddenItems={hiddenLocations.map((entry) => ({ id: entry.id, label: entry.name }))}
        onRemove={handleRemoveLocation}
        onAddBack={handleAddBackLocation}
        emptyLabel="No locations yet."
        collapsible
      />

      <HideableItemsSection
        title="Species shown in Log dropdown"
        activeItems={activeSpecies.map((entry) => ({ id: entry.id, label: formatSpeciesLabel(entry) }))}
        hiddenItems={hiddenSpecies.map((entry) => ({ id: entry.id, label: formatSpeciesLabel(entry) }))}
        onRemove={handleRemoveSpecies}
        onAddBack={handleAddBackSpecies}
        emptyLabel="No species yet."
        collapsible
      />
    </ScreenStub>
  );
}

/**
 * An active/removable list with a collapsible "N hidden" section below for
 * adding previously-hidden items back, instead of a flat toggle-per-row
 * list. When `collapsible` is set, the active list itself also starts
 * closed behind a summary line - for a list long enough (all species) that
 * it shouldn't dump onto the screen unless you're actually managing it.
 */
function HideableItemsSection({
  title,
  activeItems,
  hiddenItems,
  onRemove,
  onAddBack,
  emptyLabel,
  collapsible = false,
}: {
  title: string;
  activeItems: PickedItem[];
  hiddenItems: PickedItem[];
  onRemove: (id: string) => void;
  onAddBack: (id: string) => void;
  emptyLabel: string;
  collapsible?: boolean;
}) {
  const [expanded, setExpanded] = useState(!collapsible);
  const [showHidden, setShowHidden] = useState(false);

  return (
    <Section title={title}>
      {collapsible && (
        <Pressable onPress={() => setExpanded((current) => !current)} hitSlop={8}>
          <ThemedText type="small" themeColor="textSecondary">
            {expanded ? 'Hide' : 'Show'} {activeItems.length} active
            {hiddenItems.length > 0 ? `, ${hiddenItems.length} hidden` : ''}
          </ThemedText>
        </Pressable>
      )}
      {expanded && (
        <>
          <PickedItemsList items={activeItems} onRemove={onRemove} emptyLabel={emptyLabel} actionIcon="×" />
          {hiddenItems.length > 0 && (
            <View style={styles.hiddenSection}>
              <Pressable onPress={() => setShowHidden((current) => !current)} hitSlop={8}>
                <ThemedText type="small" themeColor="textSecondary">
                  {showHidden ? 'Hide' : 'Show'} {hiddenItems.length} hidden
                </ThemedText>
              </Pressable>
              {showHidden && (
                <View style={styles.hiddenList}>
                  <PickedItemsList items={hiddenItems} onRemove={onAddBack} actionIcon="+" emptyLabel="" />
                </View>
              )}
            </View>
          )}
        </>
      )}
    </Section>
  );
}

function Section({
  title,
  titleAction,
  children,
}: {
  title: string;
  /** Optional inline action rendered next to the title, e.g. an info tooltip. */
  titleAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {titleAction}
      </View>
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
  row: {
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  hiddenSection: {
    gap: Spacing.two,
  },
  hiddenList: {
    opacity: 0.7,
  },
  helperText: {
    marginBottom: Spacing.one,
  },
  errorText: {
    color: '#c0392b',
  },
});
