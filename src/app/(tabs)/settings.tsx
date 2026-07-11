import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { InfoTooltip } from '@/components/info-tooltip';
import { ScreenStub } from '@/components/screen-stub';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import {
  getSettings,
  listAllLocations,
  setCountTracking,
  setDefaultScreen,
  setHomeZip,
  setLocationActive,
  setTimeOfDayTracking,
} from '@/db';
import type { AppSettings, DefaultScreen, Location } from '@/db';
import { TIME_OF_DAY_EXPLANATION } from '@/lib/time-of-day';
import { getLocationForZip } from '@/lib/zip-location';

const DEFAULT_SCREEN_OPTIONS: { value: DefaultScreen; label: string }[] = [
  { value: 'log', label: 'Quick Log' },
  { value: 'dashboard', label: 'Dashboard' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [locations, setLocationsList] = useState<Location[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [zipInput, setZipInput] = useState('');

  useFocusEffect(
    useCallback(() => {
      Promise.all([listAllLocations(db), getSettings(db)]).then(([locationsList, appSettings]) => {
        setLocationsList(locationsList);
        setSettings(appSettings);
        setZipInput(appSettings.home_zip ?? '');
      });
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

  const handleToggleLocation = async (id: string, active: boolean) => {
    setLocationsList((current) => current.map((entry) => (entry.id === id ? { ...entry, active } : entry)));
    await setLocationActive(db, id, active);
  };

  return (
    <ScreenStub title="Settings" description="Manage your locations and preferences.">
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
        title="Home zip code"
        titleAction={<InfoTooltip text={TIME_OF_DAY_EXPLANATION} accessibilityLabel="How time of day is calculated" />}>
        <ThemedText themeColor="textSecondary" style={styles.helperText}>
          Used for sunrise/sunset-based time-of-day cutoffs.
        </ThemedText>
        <TextField
          value={zipInput}
          onChangeText={handleZipChange}
          placeholder="Home zip code"
          keyboardType="number-pad"
          maxLength={5}
        />
        {!zipRecognized && (
          <ThemedText type="small" style={styles.errorText}>
            Zip code not recognized - falling back to fixed time cutoffs.
          </ThemedText>
        )}
      </Section>

      <Section title="Locations">
        {locations.length === 0 ? (
          <ThemedText themeColor="textSecondary">No locations yet.</ThemedText>
        ) : (
          <View style={styles.list}>
            {locations.map((entry) => (
              <ThemedView key={entry.id} type="backgroundElement" style={styles.row}>
                <ThemedText style={styles.rowLabel}>{entry.name}</ThemedText>
                <Switch
                  value={entry.active}
                  onValueChange={(value) => handleToggleLocation(entry.id, value)}
                />
              </ThemedView>
            ))}
          </View>
        )}
      </Section>
    </ScreenStub>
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
  helperText: {
    marginBottom: Spacing.one,
  },
  errorText: {
    color: '#c0392b',
  },
});
