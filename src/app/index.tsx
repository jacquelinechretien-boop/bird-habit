import { Redirect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { LoadingScreen } from '@/components/loading-screen';
import type { Row } from '@/db';

type LandingState = { onboardingComplete: boolean; defaultScreen: string };

// The settings lookup below is nearly instant, but the loading screen is a
// bit of branded fun worth actually seeing - so it stays up for at least
// this long regardless of how fast the real data comes back.
const MIN_LOADING_MS = 4000;

export default function Index() {
  const db = useSQLiteContext();
  const [landing, setLanding] = useState<LandingState | null>(null);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    db.getFirstAsync<Row.Settings>('SELECT * FROM settings WHERE id = 1').then((row) => {
      setLanding({
        onboardingComplete: row?.onboarding_complete === 1,
        defaultScreen: row?.default_screen ?? 'log',
      });
    });
  }, [db]);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_LOADING_MS);
    return () => clearTimeout(timer);
  }, []);

  if (landing === null || !minTimeElapsed) {
    return <LoadingScreen />;
  }

  if (!landing.onboardingComplete) {
    return <Redirect href="/onboarding/welcome" />;
  }

  return <Redirect href={landing.defaultScreen === 'dashboard' ? '/dashboard' : '/(tabs)'} />;
}
