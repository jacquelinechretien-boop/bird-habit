import type { TimeOfDay } from '@/db';
import { computeSolarTimes } from '@/lib/solar';
import type { LatLon } from '@/lib/zip-location';

/** Shared copy explaining the time-of-day cutoffs - shown from Quick Log's info button and the zip code prompt during setup. */
export const TIME_OF_DAY_EXPLANATION =
  "Morning, afternoon, evening, and night are defined based on your home zip code's actual sunrise, solar noon, and sunset for that date, so the cutoffs shift correctly with the seasons. If no zip code is specified, default cutoffs of 12pm/5pm/9pm/5am are used instead.";

/**
 * Categorizes a timestamp into morning/afternoon/evening/night. When a home
 * location is known, this is based on that day's actual dawn/sunset/dusk -
 * so the boundaries shift with the seasons instead of using fixed clock
 * hours that mean very different things in a New England June vs. December.
 * Falls back to fixed clock cutoffs only if no home zip has been set yet.
 */
export function deriveTimeOfDay(date: Date, location?: LatLon | null): TimeOfDay {
  if (location) {
    const solar = computeSolarTimes(date, location.latitude, location.longitude);
    if (solar) {
      const time = date.getTime();
      if (time < solar.dawn.getTime() || time >= solar.dusk.getTime()) return 'night';

      const daylightMs = solar.dusk.getTime() - solar.dawn.getTime();
      const sinceDawn = time - solar.dawn.getTime();
      const third = daylightMs / 3;
      if (sinceDawn < third) return 'morning';
      if (sinceDawn < 2 * third) return 'afternoon';
      return 'evening';
    }
  }

  const hour = date.getHours();
  if (hour < 5) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}
