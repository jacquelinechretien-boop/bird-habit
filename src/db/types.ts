export type TimeOfDay = 'morning' | 'afternoon' | 'evening';
export type SpeciesSex = 'male' | 'female' | 'unknown';
export type DefaultScreen = 'log' | 'dashboard';

export interface Species {
  id: string;
  ebird_species_code: string;
  common_name: string;
  sex: SpeciesSex | null;
  active: boolean;
}

export interface Location {
  id: string;
  name: string;
  active: boolean;
}

export interface Observation {
  id: string;
  species_id: string;
  location_id: string;
  timestamp: string;
  time_of_day: TimeOfDay | null;
  count: number;
  notes: string | null;
}

export interface AppSettings {
  time_of_day_tracking: boolean;
  onboarding_complete: boolean;
  default_screen: DefaultScreen;
  count_tracking: boolean;
}

/** An observation joined with the species/location fields dashboard stats need to label it. */
export interface ObservationRecord extends Observation {
  ebird_species_code: string;
  common_name: string;
  sex: SpeciesSex | null;
  location_name: string;
}

/** A species identified by its eBird code - the identity that spans all sex variant rows. */
export interface SpeciesSummary {
  ebird_species_code: string;
  common_name: string;
}

export interface SpeciesLastSeen {
  speciesCode: string;
  commonName: string;
  lastSeen: string;
}

/** Raw row shapes as stored in SQLite (booleans as 0/1). */
export namespace Row {
  export interface Species {
    id: string;
    ebird_species_code: string;
    common_name: string;
    sex: SpeciesSex | null;
    active: number;
  }

  export interface Location {
    id: string;
    name: string;
    active: number;
  }

  export interface Observation {
    id: string;
    species_id: string;
    location_id: string;
    timestamp: string;
    time_of_day: TimeOfDay | null;
    count: number;
    notes: string | null;
  }

  export interface Settings {
    id: number;
    time_of_day_tracking: number;
    onboarding_complete: number;
    default_screen: DefaultScreen;
    count_tracking: number;
  }
}
