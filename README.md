# Bird Habit

*Feed the habit.*

A local-first Expo app for logging the birds you see, wherever you're watching from — no accounts, no server, everything stays on your device.

## Features

- **Quick Log** — log a sighting in a few taps: species (with eBird taxonomy search), location, sex, time of day, and notes.
- **Dashboard** — sightings timeline, location and time-of-day breakdowns, a running species-by-month chart, and rotating stats.
- **Species Detail** — a per-species page with a monthly trend chart, sex breakdown, location breakdown, and your notes.
- **Settings** — manage locations, choose your default screen, and toggle optional tracking (time of day, count of individuals).

## Tech stack

- [Expo](https://expo.dev) + Expo Router (file-based routing)
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) for local, on-device storage
- TypeScript throughout
- Bundled [eBird](https://ebird.org) taxonomy for species search

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

This project uses [file-based routing](https://docs.expo.dev/router/introduction) — screens live under `src/app`.
