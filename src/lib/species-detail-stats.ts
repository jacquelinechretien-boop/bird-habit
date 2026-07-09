import type { ObservationRecord } from '@/db';

export type LocationTally = { locationId: string; label: string; count: number };

export function buildLocationBreakdown(observations: ObservationRecord[]): LocationTally[] {
  const totals = new Map<string, LocationTally>();
  for (const obs of observations) {
    const existing = totals.get(obs.location_id);
    if (existing) {
      existing.count += 1;
    } else {
      totals.set(obs.location_id, { locationId: obs.location_id, label: obs.location_name, count: 1 });
    }
  }
  return Array.from(totals.values()).sort((a, b) => b.count - a.count);
}

export type SexTally = { sex: 'male' | 'female' | 'unknown'; label: string; count: number };

/**
 * Male/female/unknown sighting counts for a species. Returns [] if this
 * species has never had sex recorded on any sighting, so the widget can hide
 * entirely rather than show empty bars for species that don't track it. The
 * "Unknown" bucket only appears when it's actually been used - most species
 * will never have one, so an always-zero bar would just be noise.
 */
export function buildSexBreakdown(observations: ObservationRecord[]): SexTally[] {
  const hasSexData = observations.some((obs) => obs.sex);
  if (!hasSexData) return [];

  const counts = { male: 0, female: 0, unknown: 0 };
  for (const obs of observations) {
    if (obs.sex) counts[obs.sex] += 1;
  }
  const tallies: SexTally[] = [
    { sex: 'male', label: 'Male', count: counts.male },
    { sex: 'female', label: 'Female', count: counts.female },
  ];
  if (counts.unknown > 0) {
    tallies.push({ sex: 'unknown', label: 'Unknown', count: counts.unknown });
  }
  return tallies;
}
