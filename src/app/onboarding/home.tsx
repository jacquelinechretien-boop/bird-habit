import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { InfoTooltip } from '@/components/info-tooltip';
import { PrimaryButton } from '@/components/primary-button';
import { ScreenStub } from '@/components/screen-stub';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { completeOnboarding, getSettings, setHomeZip } from '@/db';
import { TIME_OF_DAY_EXPLANATION } from '@/lib/time-of-day';
import { getLocationForZip } from '@/lib/zip-location';

export default function HomeLocationOnboardingScreen() {
  const router = useRouter();
  const db = useSQLiteContext();
  const [zipInput, setZipInput] = useState('');

  const zipRecognized = zipInput.length < 5 || getLocationForZip(zipInput) !== null;

  const handleZipChange = (text: string) => {
    setZipInput(text.replace(/[^0-9]/g, '').slice(0, 5));
  };

  const handleFinish = async () => {
    if (zipInput.length === 5) {
      await setHomeZip(db, zipInput);
    }
    await completeOnboarding(db);
    const settings = await getSettings(db);
    router.replace(settings.default_screen === 'dashboard' ? '/dashboard' : '/(tabs)');
  };

  return (
    <ScreenStub
      title="One last thing"
      description="Add your home ZIP code so that morning/afternoon/evening/night can be based on actual sunrise and sunset near you, rather than fixed clock times.">
      <View style={styles.labelRow}>
        <ThemedText type="smallBold">Home ZIP code</ThemedText>
        <InfoTooltip text={TIME_OF_DAY_EXPLANATION} accessibilityLabel="How time of day is calculated" />
      </View>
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

      <View style={styles.finishRow}>
        <PrimaryButton label={zipInput.length === 5 ? 'Finish' : 'Skip for now'} onPress={handleFinish} />
      </View>
    </ScreenStub>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  errorText: {
    color: '#c0392b',
  },
  finishRow: {
    paddingTop: Spacing.two,
  },
});
