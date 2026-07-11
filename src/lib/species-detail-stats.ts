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

export type SexTimeline = { sex: 'male' | 'female'; label: string; total: number; dayIndexes: number[] };

/**
 * Male and female sighting days for a species within [since, since+totalDays),
 * for a dot-per-day timeline (one dot per day with >=1 sighting, like the
 * dashboard's species gantt) - lets stretches of mostly-male or mostly-female
 * activity read visually rather than as a single aggregate split. `total`
 * counts raw sightings (not distinct days), to match the count shown
 * elsewhere on the species page.
 */
export function buildSexTimelines(observations: ObservationRecord[], since: Date, totalDays: number): SexTimeline[] {
  const sinceTime = since.getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const dayIndexesBySex = { male: new Set<number>(), female: new Set<number>() };
  const totals = { male: 0, female: 0 };

  for (const obs of observations) {
    if (obs.sex !== 'male' && obs.sex !== 'female') continue;
    const dayIndex = Math.floor((new Date(obs.timestamp).getTime() - sinceTime) / msPerDay);
    if (dayIndex < 0 || dayIndex >= totalDays) continue;
    totals[obs.sex] += 1;
    dayIndexesBySex[obs.sex].add(dayIndex);
  }

  return [
    { sex: 'male', label: 'Male', total: totals.male, dayIndexes: Array.from(dayIndexesBySex.male).sort((a, b) => a - b) },
    {
      sex: 'female',
      label: 'Female',
      total: totals.female,
      dayIndexes: Array.from(dayIndexesBySex.female).sort((a, b) => a - b),
    },
  ];
}
