import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { useCallback } from 'react';
import { useColorScheme, View } from 'react-native';

import { DB_NAME, migrateDbIfNeeded } from '@/db';

SplashScreen.preventAutoHideAsync();

function AppNavigator() {
  // SQLiteProvider withholds rendering this subtree until the DB is open and
  // migrateDbIfNeeded has resolved, so this onLayout fires right when it's safe
  // to reveal the app and dismiss the native splash screen.
  const onLayout = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <View style={{ flex: 1 }} onLayout={onLayout}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="species/[code]"
          options={{ headerShown: true, title: 'Species Detail', presentation: 'modal' }}
        />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SQLiteProvider
        databaseName={DB_NAME}
        onInit={migrateDbIfNeeded}
        onError={(error) => {
          throw error;
        }}>
        <AppNavigator />
      </SQLiteProvider>
    </ThemeProvider>
  );
}
