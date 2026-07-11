export type NiceScale = { max: number; ticks: number[] };

// Extending the usual 1/2/5 "nice number" set with 2.5 so ranges in the low
// hundreds land on round steps like 25 rather than jumping straight to 50.
const STEP_CANDIDATES = [1, 2, 2.5, 5, 10];

/** Picks a rounded axis max + evenly spaced ticks (e.g. 0/25/50/75/100) that comfortably covers maxValue. */
export function computeNiceScale(maxValue: number, targetTicks = 5): NiceScale {
  if (maxValue <= 0) {
    return { max: 1, ticks: [0, 1] };
  }

  const roughStep = maxValue / targetTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const niceMultiplier = STEP_CANDIDATES.find((candidate) => candidate >= normalized) ?? 10;
  const step = niceMultiplier * magnitude;
  const max = Math.ceil(maxValue / step) * step;

  const rawTicks: number[] = [];
  for (let value = 0; value <= max + step / 2; value += step) {
    rawTicks.push(Math.round(value));
  }
  // Rounding each tick to a whole number can collapse distinct steps onto the
  // same integer when the step itself is under 1 (e.g. a maxValue of 1 with 5
  // target ticks gives a step of 0.2, and several of those round to the same
  // tick) - dedupe so callers never get repeated keys for gridlines/labels.
  const ticks = Array.from(new Set(rawTicks));
  return { max, ticks };
}
