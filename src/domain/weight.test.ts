import { formatKg, kg, roundDownTo, toKg } from './weight';

describe('weight', () => {
  it('converts kg to integer grams and back', () => {
    expect(kg(62.5)).toBe(62500);
    expect(kg(1.25)).toBe(1250);
    expect(toKg(1250)).toBe(1.25);
  });

  it('formats without trailing zeros', () => {
    expect(formatKg(kg(60))).toBe('60 kg');
    expect(formatKg(kg(62.5))).toBe('62.5 kg');
    expect(formatKg(kg(1.25), false)).toBe('1.25');
  });

  it('rounds down to a step', () => {
    expect(roundDownTo(kg(57.3), kg(2.5))).toBe(kg(55));
    expect(roundDownTo(kg(55), kg(2.5))).toBe(kg(55));
  });
});
