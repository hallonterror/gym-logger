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

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');

/**
 * Large totals. In kg: up to 10 000 kg in whole kilograms ("2 875 kg"), then
 * tonnes, with one decimal below 100 t ("23.2 t") and whole above ("732 t").
 * In lb: whole pounds with thousands grouped.
 */
export function formatVolume(grams: Grams, unit: Unit): string {
  if (unit === 'kg' && grams >= 10_000_000) {
    const tonnes = grams / 1_000_000;
    return tonnes < 100 ? `${tonnes.toFixed(1)} t` : `${group(Math.round(tonnes))} t`;
  }
  return `${group(Math.round(grams / GRAMS_PER_UNIT[unit]))} ${unit}`;
}
