export const DB_NAME = 'bird-habit.db';

/**
 * Bump this and add a branch in migrateDbIfNeeded (src/db/migrations.ts) whenever
 * the schema changes — mirrors the PRAGMA user_version pattern from the expo-sqlite docs.
 */
export const CURRENT_SCHEMA_VERSION = 6;

export const CREATE_SPECIES_TABLE = `
CREATE TABLE IF NOT EXISTS species (
  id TEXT PRIMARY KEY NOT NULL,
  ebird_species_code TEXT NOT NULL,
  common_name TEXT NOT NULL,
  sex TEXT,
  active INTEGER NOT NULL DEFAULT 1
);
`;

export const CREATE_LOCATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
`;

export const CREATE_OBSERVATIONS_TABLE = `
CREATE TABLE IF NOT EXISTS observations (
  id TEXT PRIMARY KEY NOT NULL,
  species_id TEXT NOT NULL REFERENCES species(id),
  location_id TEXT NOT NULL REFERENCES locations(id),
  timestamp TEXT NOT NULL,
  time_of_day TEXT,
  count INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  has_exact_time INTEGER NOT NULL DEFAULT 1
);
`;

export const CREATE_OBSERVATIONS_SPECIES_INDEX = `
CREATE INDEX IF NOT EXISTS idx_observations_species_id ON observations(species_id);
`;

export const CREATE_OBSERVATIONS_LOCATION_INDEX = `
CREATE INDEX IF NOT EXISTS idx_observations_location_id ON observations(location_id);
`;

export const CREATE_OBSERVATIONS_TIMESTAMP_INDEX = `
CREATE INDEX IF NOT EXISTS idx_observations_timestamp ON observations(timestamp);
`;

// Single-row table: always exactly one settings record, id fixed at 1.
export const CREATE_SETTINGS_TABLE = `
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  time_of_day_tracking INTEGER NOT NULL DEFAULT 1,
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  default_screen TEXT NOT NULL DEFAULT 'log',
  count_tracking INTEGER NOT NULL DEFAULT 0,
  home_zip TEXT
);
`;

export const SEED_SETTINGS_ROW = `
INSERT OR IGNORE INTO settings (id, time_of_day_tracking, onboarding_complete, default_screen, count_tracking)
VALUES (1, 1, 0, 'log', 0);
`;
