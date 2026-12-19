import { formatVolume, formatWeight, fromGrams, parseWeight, toGrams } from './units';

describe('units', () => {
  it('round-trips kg exactly', () => {
    expect(toGrams(62.5, 'kg')).toBe(62500);
    expect(formatWeight(62500, 'kg')).toBe('62.5 kg');
  });

  it('round-trips lb without visible gram rounding', () => {
    const bar = toGrams(45, 'lb');
    const plate = toGrams(45, 'lb');
    expect(fromGrams(bar + 2 * plate, 'lb')).toBe(135);
    expect(formatWeight(toGrams(2.5, 'lb') * 2, 'lb')).toBe('5 lb');
  });

  it('parses decimal commas and rejects junk', () => {
    expect(parseWeight('62,5', 'kg')).toBe(62500);
    expect(parseWeight(' 40 ', 'kg')).toBe(40000);
    expect(parseWeight('', 'kg')).toBeUndefined();
    expect(parseWeight('abc', 'kg')).toBeUndefined();
    expect(parseWeight('-5', 'kg')).toBeUndefined();
  });
});

describe('formatVolume', () => {
  it('shows kilograms up to 10 t, grouped', () => {
    expect(formatVolume(950_000, 'kg')).toBe('950 kg');
    expect(formatVolume(9_999_400, 'kg')).toBe('9\u2009999 kg');
  });

  it('switches to tonnes from 10 t: one decimal below 100 t, whole above', () => {
    expect(formatVolume(10_000_000, 'kg')).toBe('10.0 t');
    expect(formatVolume(23_249_000, 'kg')).toBe('23.2 t');
    expect(formatVolume(732_194_000, 'kg')).toBe('732 t');
    expect(formatVolume(1_250_400_000, 'kg')).toBe('1\u2009250 t');
  });

  it('keeps pounds', () => {
    expect(formatVolume(toGrams(25_000, 'lb'), 'lb')).toBe('25\u2009000 lb');
  });
});
