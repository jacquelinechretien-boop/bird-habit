import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="species" />
      <Stack.Screen name="locations" />
      <Stack.Screen name="home" />
    </Stack>
  );
}
