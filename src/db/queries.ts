import type { SQLiteDatabase } from 'expo-sqlite';

import { generateId } from '@/lib/id';

import type {
  AppSettings,
  DefaultScreen,
  Location,
  Observation,
  ObservationRecord,
  Row,
  Species,
  SpeciesLastSeen,
  SpeciesSex,
  SpeciesSummary,
  TimeOfDay,
} from './types';

export async function completeOnboarding(db: SQLiteDatabase) {
  await db.runAsync('UPDATE settings SET onboarding_complete = 1 WHERE id = 1');
}

export async function getSettings(db: SQLiteDatabase): Promise<AppSettings> {
  const row = await db.getFirstAsync<Row.Settings>('SELECT * FROM settings WHERE id = 1');
  return {
    time_of_day_tracking: row?.time_of_day_tracking === 1,
    onboarding_complete: row?.onboarding_complete === 1,
    default_screen: row?.default_screen ?? 'log',
    count_tracking: row?.count_tracking === 1,
    home_zip: row?.home_zip ?? null,
  };
}

export async function setTimeOfDayTracking(db: SQLiteDatabase, enabled: boolean) {
  await db.runAsync('UPDATE settings SET time_of_day_tracking = ? WHERE id = 1', enabled ? 1 : 0);
}

export async function setDefaultScreen(db: SQLiteDatabase, value: DefaultScreen) {
  await db.runAsync('UPDATE settings SET default_screen = ? WHERE id = 1', value);
}

export async function setCountTracking(db: SQLiteDatabase, enabled: boolean) {
  await db.runAsync('UPDATE settings SET count_tracking = ? WHERE id = 1', enabled ? 1 : 0);
}

export async function setHomeZip(db: SQLiteDatabase, zip: string | null) {
  await db.runAsync('UPDATE settings SET home_zip = ? WHERE id = 1', zip);
}

function rowToLocation(row: Row.Location): Location {
  return { id: row.id, name: row.name, active: row.active === 1 };
}

export async function listLocations(db: SQLiteDatabase): Promise<Location[]> {
  const rows = await db.getAllAsync<Row.Location>(
    'SELECT * FROM locations WHERE active = 1 ORDER BY rowid'
  );
  return rows.map(rowToLocation);
}

/** Every location regardless of active state, for the Settings management list. */
export async function listAllLocations(db: SQLiteDatabase): Promise<Location[]> {
  const rows = await db.getAllAsync<Row.Location>('SELECT * FROM locations ORDER BY rowid');
  return rows.map(rowToLocation);
}

export async function addLocation(db: SQLiteDatabase, name: string): Promise<Location> {
  const id = generateId();
  const trimmed = name.trim();
  await db.runAsync('INSERT INTO locations (id, name, active) VALUES (?, ?, 1)', id, trimmed);
  return { id, name: trimmed, active: true };
}

// Hard delete: only safe to call before any observation references this location
// (i.e. during onboarding). Once observations exist, deactivate instead.
export async function deleteLocation(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM locations WHERE id = ?', id);
}

export async function setLocationActive(db: SQLiteDatabase, id: string, active: boolean) {
  await db.runAsync('UPDATE locations SET active = ? WHERE id = ?', active ? 1 : 0, id);
}

/**
 * Looks up a location by name (case-insensitive), reactivating it if it was
 * previously hidden, rather than creating a duplicate row - lets "add a
 * location" work the same whether it's brand new or was just hidden.
 */
export async function findOrCreateLocation(db: SQLiteDatabase, name: string): Promise<Location> {
  const trimmed = name.trim();
  const existing = await db.getFirstAsync<Row.Location>(
    'SELECT * FROM locations WHERE name = ? COLLATE NOCASE',
    trimmed
  );
  if (existing) {
    if (existing.active !== 1) await setLocationActive(db, existing.id, true);
    return { id: existing.id, name: existing.name, active: true };
  }
  return addLocation(db, trimmed);
}

function rowToSpecies(row: Row.Species): Species {
  return {
    id: row.id,
    ebird_species_code: row.ebird_species_code,
    common_name: row.common_name,
    sex: row.sex,
    active: row.active === 1,
  };
}

export async function listSpecies(db: SQLiteDatabase): Promise<Species[]> {
  const rows = await db.getAllAsync<Row.Species>(
    'SELECT * FROM species WHERE active = 1 ORDER BY rowid'
  );
  return rows.map(rowToSpecies);
}

/** Every species regardless of active state, for the Settings management list. */
export async function listAllSpecies(db: SQLiteDatabase): Promise<Species[]> {
  const rows = await db.getAllAsync<Row.Species>('SELECT * FROM species ORDER BY rowid');
  return rows.map(rowToSpecies);
}

export async function addSpecies(
  db: SQLiteDatabase,
  ebirdSpeciesCode: string,
  commonName: string,
  sex: SpeciesSex | null = null
): Promise<Species> {
  const id = generateId();
  await db.runAsync(
    'INSERT INTO species (id, ebird_species_code, common_name, sex, active) VALUES (?, ?, ?, ?, 1)',
    id,
    ebirdSpeciesCode,
    commonName,
    sex
  );
  return { id, ebird_species_code: ebirdSpeciesCode, common_name: commonName, sex, active: true };
}

// Hard delete: only safe to call before any observation references this species
// (i.e. during onboarding). Once observations exist, deactivate instead.
export async function deleteSpecies(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM species WHERE id = ?', id);
}

export async function setSpeciesActive(db: SQLiteDatabase, id: string, active: boolean) {
  await db.runAsync('UPDATE species SET active = ? WHERE id = ?', active ? 1 : 0, id);
}

/**
 * Looks up the species row for this exact (code, sex) combination, creating it
 * if it doesn't exist yet - or reactivating it if it was previously hidden,
 * rather than creating a duplicate row. Lets Quick Log pick sex per-sighting
 * without requiring every variant to be pre-declared - each unique
 * combination still ends up as its own row.
 */
export async function findOrCreateSpecies(
  db: SQLiteDatabase,
  ebirdSpeciesCode: string,
  commonName: string,
  sex: SpeciesSex | null
): Promise<Species> {
  const rows = await db.getAllAsync<Row.Species>(
    'SELECT * FROM species WHERE ebird_species_code = ?',
    ebirdSpeciesCode
  );
  const existing = rows.find((row) => row.sex === sex);
  if (existing) {
    if (existing.active !== 1) await setSpeciesActive(db, existing.id, true);
    return { ...rowToSpecies(existing), active: true };
  }
  return addSpecies(db, ebirdSpeciesCode, commonName, sex);
}

export type NewObservation = {
  speciesId: string;
  locationId: string;
  timestamp: string;
  timeOfDay: TimeOfDay | null;
  count: number;
  notes: string | null;
  hasExactTime: boolean;
};

export async function addObservation(
  db: SQLiteDatabase,
  observation: NewObservation
): Promise<Observation> {
  const id = generateId();
  await db.runAsync(
    'INSERT INTO observations (id, species_id, location_id, timestamp, time_of_day, count, notes, has_exact_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    observation.speciesId,
    observation.locationId,
    observation.timestamp,
    observation.timeOfDay,
    observation.count,
    observation.notes,
    observation.hasExactTime ? 1 : 0
  );
  return {
    id,
    species_id: observation.speciesId,
    location_id: observation.locationId,
    timestamp: observation.timestamp,
    time_of_day: observation.timeOfDay,
    count: observation.count,
    notes: observation.notes,
    has_exact_time: observation.hasExactTime,
  };
}

type ObservationJoinRow = Row.Observation & {
  ebird_species_code: string;
  common_name: string;
  sex: SpeciesSex | null;
  location_name: string;
};

function rowToObservationRecord(row: ObservationJoinRow): ObservationRecord {
  return {
    id: row.id,
    species_id: row.species_id,
    location_id: row.location_id,
    timestamp: row.timestamp,
    time_of_day: row.time_of_day,
    count: row.count,
    notes: row.notes,
    has_exact_time: row.has_exact_time === 1,
    ebird_species_code: row.ebird_species_code,
    common_name: row.common_name,
    sex: row.sex,
    location_name: row.location_name,
  };
}

/** All observations at/after sinceISO, joined with the species/location fields needed to label them. */
export async function listObservationsSince(
  db: SQLiteDatabase,
  sinceISO: string
): Promise<ObservationRecord[]> {
  const rows = await db.getAllAsync<ObservationJoinRow>(
    `SELECT o.*, s.ebird_species_code, s.common_name, s.sex, l.name as location_name
     FROM observations o
     JOIN species s ON s.id = o.species_id
     JOIN locations l ON l.id = o.location_id
     WHERE o.timestamp >= ?
     ORDER BY o.timestamp DESC`,
    sinceISO
  );
  return rows.map(rowToObservationRecord);
}

/**
 * Most recent sighting per species, across all history (for "longest gap since"
 * stats). Grouped by eBird code rather than species_id, since a real species can
 * span multiple species rows (one per sex variant logged).
 */
export async function listSpeciesLastSeen(db: SQLiteDatabase): Promise<SpeciesLastSeen[]> {
  const rows = await db.getAllAsync<{
    ebird_species_code: string;
    common_name: string;
    last_seen: string;
  }>(
    `SELECT s.ebird_species_code, MAX(s.common_name) as common_name, MAX(o.timestamp) as last_seen
     FROM observations o
     JOIN species s ON s.id = o.species_id
     GROUP BY s.ebird_species_code`
  );
  return rows.map((row) => ({
    speciesCode: row.ebird_species_code,
    commonName: row.common_name,
    lastSeen: row.last_seen,
  }));
}

/** The eBird code most recently introduced to the log, regardless of which sex variant row was added. */
export async function getNewestSpeciesCode(db: SQLiteDatabase): Promise<SpeciesSummary | null> {
  const row = await db.getFirstAsync<{ ebird_species_code: string; common_name: string }>(
    `SELECT ebird_species_code, MAX(common_name) as common_name, MIN(rowid) as first_rowid
     FROM species
     WHERE active = 1
     GROUP BY ebird_species_code
     ORDER BY first_rowid DESC
     LIMIT 1`
  );
  return row ? { ebird_species_code: row.ebird_species_code, common_name: row.common_name } : null;
}

export async function getSpeciesByCode(db: SQLiteDatabase, code: string): Promise<SpeciesSummary | null> {
  const row = await db.getFirstAsync<{ ebird_species_code: string; common_name: string }>(
    'SELECT ebird_species_code, common_name FROM species WHERE ebird_species_code = ? LIMIT 1',
    code
  );
  return row ? { ebird_species_code: row.ebird_species_code, common_name: row.common_name } : null;
}

/** Full history for one species (across all its sex variant rows), for Species Detail. */
export async function listObservationsForSpeciesCode(
  db: SQLiteDatabase,
  code: string
): Promise<ObservationRecord[]> {
  const rows = await db.getAllAsync<ObservationJoinRow>(
    `SELECT o.*, s.ebird_species_code, s.common_name, s.sex, l.name as location_name
     FROM observations o
     JOIN species s ON s.id = o.species_id
     JOIN locations l ON l.id = o.location_id
     WHERE s.ebird_species_code = ?
     ORDER BY o.timestamp DESC`,
    code
  );
  return rows.map(rowToObservationRecord);
}
