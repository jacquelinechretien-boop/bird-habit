import type { ObservationRecord } from '@/db';

export type GanttRange = 'week' | 'month' | 'year';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Adds `deltaMonths` calendar months to `date`, clamping the day-of-month if the target month is shorter (e.g. Mar 31 minus 1 month -> Feb 28, not rolling into March). */
function addMonths(date: Date, deltaMonths: number): Date {
  const totalMonths = date.getFullYear() * 12 + date.getMonth() + deltaMonths;
  const year = Math.floor(totalMonths / 12);
  const month = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(year, month + 1, 0).getDate();
  const day = Math.min(date.getDate(), daysInTargetMonth);
  return new Date(year, month, day, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}

/**
 * Start of a "last week/month/year" window ending at `now`. Month and year
 * are calendar-accurate (e.g. "last month" from Jul 10 is Jun 10, not a flat
 * 30 days back, which would drift for any month that isn't exactly 30 days)
 * rather than a fixed day count.
 */
export function getRangeSince(range: GanttRange, now: Date): Date {
  if (range === 'week') return new Date(now.getTime() - 7 * MS_PER_DAY);
  if (range === 'month') return addMonths(now, -1);
  return addMonths(now, -12);
}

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

/** A tick's label, plus a 1-letter fallback (weekday/month initial) for narrow screens - `month`-range ticks are already numeric (e.g. "7/10") so they have no shorter form. */
export type AxisTick = { dayIndex: number; label: string; shortLabel?: string };

const WEEKDAY_INITIAL: Record<string, string> = {
  Sun: 'S',
  Mon: 'M',
  Tue: 'T',
  Wed: 'W',
  Thu: 'T',
  Fri: 'F',
  Sat: 'S',
};

const MONTH_INITIAL: Record<string, string> = {
  Jan: 'J',
  Feb: 'F',
  Mar: 'M',
  Apr: 'A',
  May: 'M',
  Jun: 'J',
  Jul: 'J',
  Aug: 'A',
  Sep: 'S',
  Oct: 'O',
  Nov: 'N',
  Dec: 'D',
};

export function buildAxisTicks(range: GanttRange, since: Date, totalDays: number): AxisTick[] {
  const msPerDay = 24 * 60 * 60 * 1000;
  const step = range === 'week' ? 1 : range === 'month' ? 7 : 30;
  const ticks: AxisTick[] = [];

  for (let dayIndex = 0; dayIndex < totalDays; dayIndex += step) {
    const date = new Date(since.getTime() + dayIndex * msPerDay);
    if (range === 'week') {
      const label = date.toLocaleDateString('en-US', { weekday: 'short' });
      ticks.push({ dayIndex, label, shortLabel: WEEKDAY_INITIAL[label] });
    } else if (range === 'month') {
      ticks.push({ dayIndex, label: `${date.getMonth() + 1}/${date.getDate()}` });
    } else {
      const label = date.toLocaleDateString('en-US', { month: 'short' });
      ticks.push({ dayIndex, label, shortLabel: MONTH_INITIAL[label] });
    }
  }

  return ticks;
}

// Below this many px per tick, labels switch to their 1-letter form (where
// one exists) rather than overlapping each other.
const COMPACT_AXIS_LABEL_THRESHOLD_PX = 28;

/** Picks a tick's full or 1-letter label depending on how much horizontal room each tick actually has. */
export function axisTickLabel(tick: AxisTick, trackWidthPx: number, tickCount: number): string {
  if (tick.shortLabel && tickCount > 0 && trackWidthPx / tickCount < COMPACT_AXIS_LABEL_THRESHOLD_PX) {
    return tick.shortLabel;
  }
  return tick.label;
}

// Rough allowance for the screen's own side padding plus the gap between the
// row label and the axis track - doesn't need to be exact, just enough to
// tell a cramped phone width from a roomy one.
const ESTIMATED_CHROME_PX = 64;

/** Estimates how much horizontal room the axis track has, from the window width alone - more reliable than a layout measurement, which can arrive late or not at all depending on the platform. */
export function estimateAxisTrackWidth(windowWidth: number, labelWidth: number): number {
  return Math.max(0, windowWidth - labelWidth - ESTIMATED_CHROME_PX);
}
