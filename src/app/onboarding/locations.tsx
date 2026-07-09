import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PickedItemsList } from '@/components/picked-items-list';
import { PrimaryButton } from '@/components/primary-button';
import { ScreenStub } from '@/components/screen-stub';
import { TextField } from '@/components/text-field';
import { addLocation, completeOnboarding, deleteLocation, getSettings, listLocations } from '@/db';
import type { Location } from '@/db';
import { Spacing } from '@/constants/theme';

export default function LocationsOnboardingScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);

  useEffect(() => {
    listLocations(db).then(setLocations);
  }, [db]);

  const handleAdd = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const location = await addLocation(db, trimmed);
    setLocations((current) => [...current, location]);
    setName('');
  };

  const handleRemove = async (id: string) => {
    await deleteLocation(db, id);
    setLocations((current) => current.filter((location) => location.id !== id));
  };

  const handleFinish = async () => {
    await completeOnboarding(db);
    const settings = await getSettings(db);
    router.replace(settings.default_screen === 'dashboard' ? '/dashboard' : '/(tabs)');
  };

  return (
    <ScreenStub
      title="Set up locations"
      description='Add the spots you watch from, e.g. "Window feeder" or "Maple tree" — freeform, no set list.'>
      <View style={styles.addRow}>
        <TextField
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Location name"
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <PrimaryButton label="Add" onPress={handleAdd} />
      </View>

      <PickedItemsList
        items={locations.map((location) => ({ id: location.id, label: location.name }))}
        onRemove={handleRemove}
        emptyLabel="No locations added yet."
      />

      <View style={styles.finishRow}>
        <PrimaryButton
          label={locations.length === 0 ? 'Skip for now' : 'Finish'}
          onPress={handleFinish}
        />
      </View>
    </ScreenStub>
  );
}

const styles = StyleSheet.create({
  addRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  input: {
    flex: 1,
  },
  finishRow: {
    paddingTop: Spacing.two,
  },
});
