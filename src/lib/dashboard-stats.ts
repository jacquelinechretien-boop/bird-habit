import type { ObservationRecord, SpeciesLastSeen, TimeOfDay } from '@/db';

const TIME_OF_DAY_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

export type SpeciesTally = { speciesCode: string; label: string; total: number };

/** Grouped by eBird code (not species_id) so sex variants of the same species count as one. */
export function topSpecies(observations: ObservationRecord[], limit = 5): SpeciesTally[] {
  const totals = new Map<string, SpeciesTally>();
  for (const obs of observations) {
    const existing = totals.get(obs.ebird_species_code);
    if (existing) {
      existing.total += obs.count;
    } else {
      totals.set(obs.ebird_species_code, {
        speciesCode: obs.ebird_species_code,
        label: obs.common_name,
        total: obs.count,
      });
    }
  }
  return Array.from(totals.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export function filterSince(observations: ObservationRecord[], since: Date): ObservationRecord[] {
  const sinceTime = since.getTime();
  return observations.filter((obs) => new Date(obs.timestamp).getTime() >= sinceTime);
}

/** Bounded on both ends, so a "last N days" window can't also sweep in stray future-dated entries. */
export function filterBetween(observations: ObservationRecord[], since: Date, until: Date): ObservationRecord[] {
  const sinceTime = since.getTime();
  const untilTime = until.getTime();
  return observations.filter((obs) => {
    const time = new Date(obs.timestamp).getTime();
    return time >= sinceTime && time <= untilTime;
  });
}

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Observations whose local calendar day matches `day` exactly (not just >= its start). */
export function filterOnDay(observations: ObservationRecord[], day: Date): ObservationRecord[] {
  const key = localDayKey(day);
  return observations.filter((obs) => localDayKey(new Date(obs.timestamp)) === key);
}

/** % of days elapsed so far this month that have at least one observation. */
export function percentDaysLoggedThisMonth(observations: ObservationRecord[], now: Date): number {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  // Exclude anything dated later today/this month - a future-dated stray
  // observation shouldn't be able to push this over 100%.
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const thisMonthSoFar = observations.filter((obs) => {
    const time = new Date(obs.timestamp).getTime();
    return time >= monthStart && time <= todayEnd;
  });
  const days = new Set(thisMonthSoFar.map((obs) => localDayKey(new Date(obs.timestamp))));
  const daysElapsed = now.getDate();
  return daysElapsed === 0 ? 0 : Math.round((days.size / daysElapsed) * 100);
}

/** Ignores observations logged without an exact time - their timestamp is just a midnight placeholder, not a real hour. */
export function mostActiveHour(observations: ObservationRecord[]): number | null {
  const timed = observations.filter((obs) => obs.has_exact_time);
  if (timed.length === 0) return null;
  const counts = new Array(24).fill(0);
  for (const obs of timed) {
    counts[new Date(obs.timestamp).getHours()] += 1;
  }
  let best = 0;
  for (let hour = 1; hour < 24; hour++) {
    if (counts[hour] > counts[best]) best = hour;
  }
  return counts[best] > 0 ? best : null;
}

export function formatHour(hour: number): string {
  const period = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}${period}`;
}

export function longestGapSpecies(
  lastSeen: SpeciesLastSeen[],
  now: Date
): { label: string; days: number } | null {
  let worst: SpeciesLastSeen | null = null;
  let worstDays = -1;
  for (const entry of lastSeen) {
    const days = Math.floor((now.getTime() - new Date(entry.lastSeen).getTime()) / (1000 * 60 * 60 * 24));
    if (days > worstDays) {
      worstDays = days;
      worst = entry;
    }
  }
  if (!worst) return null;
  return {
    label: worst.commonName,
    days: worstDays,
  };
}

/** Changes every 7 days from the epoch - stable within a week, deterministic. */
export function weekIndex(now: Date): number {
  return Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
}

export type TimeOfDayTally = { timeOfDay: TimeOfDay; label: string; count: number };

/** Sightings grouped by morning/afternoon/evening - excludes observations logged without a time of day. */
export function buildTimeOfDayBreakdown(observations: ObservationRecord[]): TimeOfDayTally[] {
  const counts: Record<TimeOfDay, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const obs of observations) {
    if (obs.time_of_day) counts[obs.time_of_day] += 1;
  }
  return TIME_OF_DAY_ORDER.map((timeOfDay) => ({
    timeOfDay,
    label: timeOfDay[0].toUpperCase() + timeOfDay.slice(1),
    count: counts[timeOfDay],
  }));
}
