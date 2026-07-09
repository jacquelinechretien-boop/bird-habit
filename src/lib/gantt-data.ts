import type { ObservationRecord } from '@/db';

export type GanttRange = 'week' | 'month' | 'year';

export const GANTT_RANGE_DAYS: Record<GanttRange, number> = {
  week: 7,
  month: 30,
  year: 365,
};

export type TimelineDay = { dayIndex: number; audioOnly: boolean };
export type SpeciesTimeline = { speciesCode: string; label: string; days: TimelineDay[] };

const AUDIO_ONLY_LOCATION = 'heard only';

/**
 * One row per species with >=1 sighting in [since, since+totalDays) - species
 * with none are naturally absent. Grouped by eBird code (not species_id) so
 * sex variants of the same species share one timeline row.
 */
export function buildSpeciesTimelines(
  observations: ObservationRecord[],
  since: Date,
  totalDays: number
): SpeciesTimeline[] {
  const sinceTime = since.getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const bySpecies = new Map<string, { label: string; days: Map<number, boolean> }>();

  for (const obs of observations) {
    const dayIndex = Math.floor((new Date(obs.timestamp).getTime() - sinceTime) / msPerDay);
    if (dayIndex < 0 || dayIndex >= totalDays) continue;

    const isAudioOnly = obs.location_name.trim().toLowerCase() === AUDIO_ONLY_LOCATION;

    let entry = bySpecies.get(obs.ebird_species_code);
    if (!entry) {
      entry = { label: obs.common_name, days: new Map() };
      bySpecies.set(obs.ebird_species_code, entry);
    }

    // A day only counts as audio-only if every sighting that day was heard-only;
    // any visual confirmation the same day upgrades it to a confirmed sighting.
    const existing = entry.days.get(dayIndex);
    if (existing === undefined || (existing && !isAudioOnly)) {
      entry.days.set(dayIndex, isAudioOnly);
    }
  }

  return Array.from(bySpecies.entries())
    .map(([speciesCode, { label, days }]) => ({
      speciesCode,
      label,
      days: Array.from(days.entries())
        .map(([dayIndex, audioOnly]) => ({ dayIndex, audioOnly }))
        .sort((a, b) => a.dayIndex - b.dayIndex),
    }))
    .sort((a, b) => b.days.length - a.days.length);
}

export type AxisTick = { dayIndex: number; label: string };

export function buildAxisTicks(range: GanttRange, since: Date, totalDays: number): AxisTick[] {
  const msPerDay = 24 * 60 * 60 * 1000;
  const step = range === 'week' ? 1 : range === 'month' ? 7 : 30;
  const ticks: AxisTick[] = [];

  for (let dayIndex = 0; dayIndex < totalDays; dayIndex += step) {
    const date = new Date(since.getTime() + dayIndex * msPerDay);
    const label =
      range === 'week'
        ? date.toLocaleDateString('en-US', { weekday: 'short' })
        : range === 'month'
          ? `${date.getMonth() + 1}/${date.getDate()}`
          : date.toLocaleDateString('en-US', { month: 'short' });
    ticks.push({ dayIndex, label });
  }

  return ticks;
}
