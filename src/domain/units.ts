import { Grams } from './weight';

export type Unit = 'kg' | 'lb';

export const GRAMS_PER_UNIT: Record<Unit, number> = { kg: 1000, lb: 453.59237 };

/** Converts a number typed in `unit` to grams. */
export function toGrams(value: number, unit: Unit): Grams {
  return Math.round(value * GRAMS_PER_UNIT[unit]);
}

/** Converts grams to `unit`, rounded to what is meaningful in the gym. */
export function fromGrams(grams: Grams, unit: Unit): number {
  const value = grams / GRAMS_PER_UNIT[unit];
  // kg: 1 g precision (1.25 kg plates); lb: 0.05 lb hides gram rounding.
  const step = unit === 'kg' ? 1000 : 20;
  return Math.round(value * step) / step;
}

export function formatWeight(grams: Grams, unit: Unit, withUnit = true): string {
  const text = fromGrams(grams, unit).toString();
  return withUnit ? `${text} ${unit}` : text;
}

/** Parses user input like "62,5" or "62.5"; undefined if it isn't a number ≥ 0. */
export function parseWeight(text: string, unit: Unit): Grams | undefined {
  const value = Number(text.trim().replace(',', '.'));
  if (text.trim() === '' || !Number.isFinite(value) || value < 0) return undefined;
  return toGrams(value, unit);
}

/** Large totals, rounded to whole units with thousands grouped: "12 345 kg". */
export function formatVolume(grams: Grams, unit: Unit): string {
  const whole = Math.round(grams / GRAMS_PER_UNIT[unit]);
  return `${String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009')} ${unit}`;
}
