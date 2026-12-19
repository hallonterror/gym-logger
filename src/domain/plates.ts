import { toGrams, Unit } from './units';
import { Grams, kg } from './weight';

export interface Plate {
  weight: Grams;
  /** Number of pairs available (one plate per side). */
  pairs: number;
  /** Display colour (hex). */
  color: string;
  /** Relative diameter, 1 = full-size bumper. Used for drawing. */
  size: number;
}

/** Eleiko/IWF colour coding, with a typical gym's number of pairs. */
export const ELEIKO_PLATES: readonly Plate[] = [
  { weight: kg(25), pairs: 4, color: '#d32f2f', size: 1 },
  { weight: kg(20), pairs: 2, color: '#1565c0', size: 1 },
  { weight: kg(15), pairs: 2, color: '#f9a825', size: 1 },
  { weight: kg(10), pairs: 2, color: '#2e7d32', size: 1 },
  { weight: kg(5), pairs: 2, color: '#eeeeee', size: 0.6 },
  { weight: kg(2.5), pairs: 2, color: '#d32f2f', size: 0.5 },
  { weight: kg(1.25), pairs: 2, color: '#9e9e9e', size: 0.4 },
];

export const DEFAULT_BAR: Grams = kg(20);

/** Standard pound plates (bumper colours). */
export const POUND_PLATES: readonly Plate[] = [
  { weight: toGrams(45, 'lb'), pairs: 4, color: '#1565c0', size: 1 },
  { weight: toGrams(35, 'lb'), pairs: 2, color: '#f9a825', size: 1 },
  { weight: toGrams(25, 'lb'), pairs: 2, color: '#2e7d32', size: 1 },
  { weight: toGrams(10, 'lb'), pairs: 2, color: '#424242', size: 0.6 },
  { weight: toGrams(5, 'lb'), pairs: 2, color: '#424242', size: 0.45 },
  { weight: toGrams(2.5, 'lb'), pairs: 2, color: '#424242', size: 0.4 },
];

export function platesFor(unit: Unit): readonly Plate[] {
  return unit === 'lb' ? POUND_PLATES : ELEIKO_PLATES;
}

/** Grams of rounding tolerated when matching a total (see loadBar). */
const ROUNDING_SLACK = 5;

export interface PlateLoad {
  /** Plates on ONE side, heaviest (innermost) first. */
  perSide: Plate[];
  /** Total that is actually loaded, including the bar. */
  loaded: Grams;
  /** What could not be made with the available plates (target − loaded). */
  remainder: Grams;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Compares two ascending lists of plate indices (lower index = heavier plate). */
function heavierFirst(a: number[], b: number[]): number {
  for (let k = 0; k < Math.min(a.length, b.length); k++) {
    if (a[k] !== b[k]) return a[k] - b[k];
  }
  return a.length - b.length;
}

/**
 * Finds the plates for one side that make `total` with the fewest plates.
 * If the total can't be made exactly, loads the heaviest total below it.
 */
export function loadBar(
  total: Grams,
  bar: Grams = DEFAULT_BAR,
  inventory: readonly Plate[] = ELEIKO_PLATES,
): PlateLoad {
  const plates = inventory
    .filter((p) => p.pairs > 0 && p.weight > 0)
    .slice()
    .sort((a, b) => b.weight - a.weight);
  const perSideTarget = Math.max(0, Math.floor((total - bar) / 2));

  if (plates.length === 0 || perSideTarget === 0) {
    const loaded = Math.min(total, bar);
    return { perSide: [], loaded, remainder: total - loaded };
  }

  // Bounded knapsack over units of the plates' common divisor:
  // best[s] = fewest plates that sum to exactly s units.
  const unit = plates.reduce((g, p) => gcd(g, p.weight), 0);
  // Pound plates are stored as rounded grams, so a total can be a few grams
  // short of the exact plate sum; allow for that instead of dropping a step.
  const target = Math.floor((perSideTarget + ROUNDING_SLACK) / unit);
  const INF = Number.MAX_SAFE_INTEGER;
  const best = new Array<number>(target + 1).fill(INF);
  const choice: number[][] = Array.from({ length: target + 1 }, () => []);
  best[0] = 0;

  for (let i = 0; i < plates.length; i++) {
    const w = plates[i].weight / unit;
    for (let n = 0; n < plates[i].pairs; n++) {
      for (let s = target; s >= w; s--) {
        if (best[s - w] === INF) continue;
        const count = best[s - w] + 1;
        const candidate = [...choice[s - w], i].sort((a, b) => a - b);
        // Fewest plates wins; on a tie prefer heavier plates (25+15 over 20+20).
        if (count < best[s] || (count === best[s] && heavierFirst(candidate, choice[s]) < 0)) {
          best[s] = count;
          choice[s] = candidate;
        }
      }
    }
  }

  let reached = target;
  while (reached > 0 && best[reached] === INF) reached--;

  const perSide = choice[reached].map((i) => plates[i]).sort((a, b) => b.weight - a.weight);
  const loaded = bar + 2 * reached * unit;
  return { perSide, loaded, remainder: total - loaded };
}
