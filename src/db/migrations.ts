import type { SQLiteDatabase } from 'expo-sqlite';

import {
  CREATE_LOCATIONS_TABLE,
  CREATE_OBSERVATIONS_LOCATION_INDEX,
  CREATE_OBSERVATIONS_SPECIES_INDEX,
  CREATE_OBSERVATIONS_TABLE,
  CREATE_OBSERVATIONS_TIMESTAMP_INDEX,
  CREATE_SETTINGS_TABLE,
  CREATE_SPECIES_TABLE,
  CURRENT_SCHEMA_VERSION,
  SEED_SETTINGS_ROW,
} from './schema';

/**
 * Runs on every app start via SQLiteProvider's onInit. Uses PRAGMA user_version
 * to skip work once a device is already on the current schema version.
 */
export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = result?.user_version ?? 0;

  if (currentVersion >= CURRENT_SCHEMA_VERSION) {
    return;
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      ${CREATE_SPECIES_TABLE}
      ${CREATE_LOCATIONS_TABLE}
      ${CREATE_OBSERVATIONS_TABLE}
      ${CREATE_OBSERVATIONS_SPECIES_INDEX}
      ${CREATE_OBSERVATIONS_LOCATION_INDEX}
      ${CREATE_OBSERVATIONS_TIMESTAMP_INDEX}
      ${CREATE_SETTINGS_TABLE}
      ${SEED_SETTINGS_ROW}
    `);
    currentVersion = 1;
  }

  if (currentVersion === 1) {
    // CREATE_SPECIES_TABLE already reflects the sex schema (it was edited in
    // place rather than versioned), so a fresh v0->v1 install never has
    // variant_tag to begin with. Check before touching columns so this step is
    // safe whether it's migrating a real old database or just fast-forwarding.
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(species)');
    const columnNames = new Set(columns.map((column) => column.name));

    if (columnNames.has('variant_tag')) {
      await db.execAsync('ALTER TABLE species DROP COLUMN variant_tag');
    }
    if (!columnNames.has('sex')) {
      await db.execAsync('ALTER TABLE species ADD COLUMN sex TEXT');
    }
    currentVersion = 2;
  }

  if (currentVersion === 2) {
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(settings)');
    const columnNames = new Set(columns.map((column) => column.name));

    if (!columnNames.has('default_screen')) {
      await db.execAsync("ALTER TABLE settings ADD COLUMN default_screen TEXT NOT NULL DEFAULT 'log'");
    }
    currentVersion = 3;
  }

  if (currentVersion === 3) {
    const speciesColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(species)');
    if (speciesColumns.some((column) => column.name === 'age')) {
      await db.execAsync('ALTER TABLE species DROP COLUMN age');
    }

    const settingsColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(settings)');
    if (!settingsColumns.some((column) => column.name === 'count_tracking')) {
      await db.execAsync('ALTER TABLE settings ADD COLUMN count_tracking INTEGER NOT NULL DEFAULT 0');
    }
    currentVersion = 4;
  }

  if (currentVersion === 4) {
    // Distinguishes "no exact time was given" (defaults to a midnight
    // placeholder timestamp) from a genuine midnight sighting - existing rows
    // all had a real time entered, so they default to true.
    const observationColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(observations)');
    if (!observationColumns.some((column) => column.name === 'has_exact_time')) {
      await db.execAsync('ALTER TABLE observations ADD COLUMN has_exact_time INTEGER NOT NULL DEFAULT 1');
    }
    currentVersion = 5;
  }

  if (currentVersion === 5) {
    const settingsColumns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(settings)');
    if (!settingsColumns.some((column) => column.name === 'home_zip')) {
      await db.execAsync('ALTER TABLE settings ADD COLUMN home_zip TEXT');
    }
    currentVersion = 6;
  }

  await db.execAsync(`PRAGMA user_version = ${currentVersion}`);
}
