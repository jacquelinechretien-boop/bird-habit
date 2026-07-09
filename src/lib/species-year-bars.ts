import type { ObservationRecord } from '@/db';

export type MonthSexBreakdown = { male: number; female: number; both: number };

export type SpeciesYearBar = {
  speciesCode: string;
  label: string;
  monthDays: number[];
  total: number;
  /** Per-month male/female/both-in-a-day counts, for species with any sex data. */
  monthSexBreakdown: MonthSexBreakdown[];
  /** True if this species has ever had a sighting logged as male or female. */
  hasSexData: boolean;
};

/**
 * One bar per species: distinct days seen/heard in each of the 12 months this
 * year. Grouped by eBird code (not species_id) so sex variants of the same
 * species combine into a single bar.
 */
export function buildSpeciesYearBars(observations: ObservationRecord[]): SpeciesYearBar[] {
  const bySpecies = new Map<
    string,
    {
      label: string;
      daysByMonth: Map<number, Set<string>>;
      maleDaysByMonth: Map<number, Set<string>>;
      femaleDaysByMonth: Map<number, Set<string>>;
    }
  >();

  for (const obs of observations) {
    const date = new Date(obs.timestamp);
    const month = date.getMonth();
    const dayKey = `${date.getFullYear()}-${month}-${date.getDate()}`;

    let entry = bySpecies.get(obs.ebird_species_code);
    if (!entry) {
      entry = {
        label: obs.common_name,
        daysByMonth: new Map(),
        maleDaysByMonth: new Map(),
        femaleDaysByMonth: new Map(),
      };
      bySpecies.set(obs.ebird_species_code, entry);
    }

    addToMonthSet(entry.daysByMonth, month, dayKey);
    if (obs.sex === 'male') addToMonthSet(entry.maleDaysByMonth, month, dayKey);
    if (obs.sex === 'female') addToMonthSet(entry.femaleDaysByMonth, month, dayKey);
  }

  return Array.from(bySpecies.entries())
    .map(([speciesCode, { label, daysByMonth, maleDaysByMonth, femaleDaysByMonth }]) => {
      const monthDays = Array.from({ length: 12 }, (_, month) => daysByMonth.get(month)?.size ?? 0);
      const monthSexBreakdown = Array.from({ length: 12 }, (_, month) => {
        const maleSet = maleDaysByMonth.get(month);
        const femaleSet = femaleDaysByMonth.get(month);
        const both = maleSet && femaleSet ? [...maleSet].filter((day) => femaleSet.has(day)).length : 0;
        return { male: maleSet?.size ?? 0, female: femaleSet?.size ?? 0, both };
      });
      const hasSexData = maleDaysByMonth.size > 0 || femaleDaysByMonth.size > 0;
      return {
        speciesCode,
        label,
        monthDays,
        total: monthDays.reduce((sum, n) => sum + n, 0),
        monthSexBreakdown,
        hasSexData,
      };
    })
    .sort((a, b) => b.total - a.total);
}

function addToMonthSet(map: Map<number, Set<string>>, month: number, dayKey: string) {
  let set = map.get(month);
  if (!set) {
    set = new Set();
    map.set(month, set);
  }
  set.add(dayKey);
}

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 4 season hues, 3 shades each (light->dark following the season's chronological order).
export const MONTH_COLORS = [
  '#5fa8d3', // Jan - winter
  '#1f6fa3', // Feb - winter
  '#b8e0b0', // Mar - spring
  '#7cc26e', // Apr - spring
  '#3e8e34', // May - spring
  '#ffe08a', // Jun - summer
  '#ffc94d', // Jul - summer
  '#f2a71b', // Aug - summer
  '#f2b28a', // Sep - fall
  '#e8783f', // Oct - fall
  '#c94f1f', // Nov - fall
  '#a8d4e8', // Dec - winter
];
