import { Redirect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { LoadingScreen } from '@/components/loading-screen';
import type { Row } from '@/db';

type LandingState = { onboardingComplete: boolean; defaultScreen: string };

export default function Index() {
  const db = useSQLiteContext();
  const [landing, setLanding] = useState<LandingState | null>(null);

  useEffect(() => {
    db.getFirstAsync<Row.Settings>('SELECT * FROM settings WHERE id = 1').then((row) => {
      setLanding({
        onboardingComplete: row?.onboarding_complete === 1,
        defaultScreen: row?.default_screen ?? 'log',
      });
    });
  }, [db]);

  if (landing === null) {
    return <LoadingScreen />;
  }

  if (!landing.onboardingComplete) {
    return <Redirect href="/onboarding/welcome" />;
  }

  return <Redirect href={landing.defaultScreen === 'dashboard' ? '/dashboard' : '/(tabs)'} />;
}
