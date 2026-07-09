import { useRouter } from 'expo-router';

import { PrimaryButton } from '@/components/primary-button';
import { ScreenStub } from '@/components/screen-stub';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <ScreenStub
      title="Bird Habit"
      subtitle="Feed the habit."
      description="Log the birds you see, keep your own species and location lists, and export to eBird whenever you want. Everything stays on this device.">
      <PrimaryButton label="Get Started" onPress={() => router.push('/onboarding/species')} />
    </ScreenStub>
  );
}
