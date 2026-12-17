/**
 * Weights are stored as integer grams so plate maths (2.5 kg, 1.25 kg) is exact.
 */
export type Grams = number;

export const kg = (value: number): Grams => Math.round(value * 1000);

export const toKg = (grams: Grams): number => grams / 1000;

/** Formats grams as kg without trailing zeros, e.g. 62500 → "62.5 kg". */
export function formatKg(grams: Grams, withUnit = true): string {
  const text = Number(toKg(grams).toFixed(3)).toString();
  return withUnit ? `${text} kg` : text;
}

/** Rounds down to the nearest multiple of `step` (both in grams). */
export function roundDownTo(grams: Grams, step: Grams): Grams {
  if (step <= 0) return grams;
  return Math.floor(grams / step) * step;
}
