import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { ChipRow } from '@/components/chip-row';
import { ScreenStub } from '@/components/screen-stub';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import {
  getSettings,
  listAllLocations,
  setCountTracking,
  setDefaultScreen,
  setLocationActive,
  setTimeOfDayTracking,
} from '@/db';
import type { AppSettings, DefaultScreen, Location } from '@/db';

const DEFAULT_SCREEN_OPTIONS: { value: DefaultScreen; label: string }[] = [
  { value: 'log', label: 'Quick Log' },
  { value: 'dashboard', label: 'Dashboard' },
];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [locations, setLocationsList] = useState<Location[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([listAllLocations(db), getSettings(db)]).then(([locationsList, appSettings]) => {
        setLocationsList(locationsList);
        setSettings(appSettings);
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

      <Section title="Time of day tracking">
        <ThemedView type="backgroundElement" style={styles.row}>
          <ThemedText style={styles.rowLabel}>Track morning / afternoon / evening in Quick Log</ThemedText>
          <Switch value={settings?.time_of_day_tracking ?? false} onValueChange={handleToggleTimeOfDay} />
        </ThemedView>
      </Section>

      <Section title="Count tracking">
        <ThemedView type="backgroundElement" style={styles.row}>
          <ThemedText style={styles.rowLabel}>Track number of individuals in Quick Log</ThemedText>
          <Switch value={settings?.count_tracking ?? false} onValueChange={handleToggleCountTracking} />
        </ThemedView>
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
  helperText: {
    marginBottom: Spacing.one,
  },
});
