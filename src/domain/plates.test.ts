import { ELEIKO_PLATES, loadBar, Plate, platesFor } from './plates';
import { fromGrams, toGrams } from './units';
import { kg, toKg } from './weight';

const sideKg = (plates: Plate[]) => plates.map((p) => toKg(p.weight));

describe('loadBar', () => {
  it('loads an empty bar', () => {
    expect(loadBar(kg(20))).toEqual({ perSide: [], loaded: kg(20), remainder: 0 });
  });

  it('uses the fewest plates, heaviest first', () => {
    expect(sideKg(loadBar(kg(100)).perSide)).toEqual([25, 15]);
    expect(sideKg(loadBar(kg(62.5)).perSide)).toEqual([20, 1.25]);
    expect(sideKg(loadBar(kg(140)).perSide)).toEqual([25, 25, 10]);
  });

  it('respects the number of pairs available', () => {
    const onlyTens: Plate[] = [{ ...ELEIKO_PLATES[3], pairs: 1 }];
    const load = loadBar(kg(60), kg(20), onlyTens);
    expect(sideKg(load.perSide)).toEqual([10]);
    expect(load.loaded).toBe(kg(40));
    expect(load.remainder).toBe(kg(20));
  });

  it('loads the heaviest total below an unreachable target', () => {
    const load = loadBar(kg(61));
    expect(load.loaded).toBe(kg(60));
    expect(load.remainder).toBe(kg(1));
  });

  it('handles a target below the bar', () => {
    expect(loadBar(kg(10))).toEqual({ perSide: [], loaded: kg(10), remainder: 0 });
  });

  it('supports a custom bar weight', () => {
    expect(sideKg(loadBar(kg(35), kg(15)).perSide)).toEqual([10]);
  });
});

describe('pound plates', () => {
  it('loads 135 lb as one 45 per side despite gram rounding', () => {
    const load = loadBar(toGrams(135, 'lb'), toGrams(45, 'lb'), platesFor('lb'));
    expect(load.perSide.map((p) => fromGrams(p.weight, 'lb'))).toEqual([45]);
    expect(Math.abs(load.remainder)).toBeLessThan(5);
  });

  it('loads 225 lb as two 45s per side', () => {
    const load = loadBar(toGrams(225, 'lb'), toGrams(45, 'lb'), platesFor('lb'));
    expect(load.perSide.map((p) => fromGrams(p.weight, 'lb'))).toEqual([45, 45]);
  });
});
