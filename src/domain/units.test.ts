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
  it('rounds and groups thousands', () => {
    expect(formatVolume(12_345_600, 'kg')).toBe('12\u2009346 kg');
    expect(formatVolume(950_000, 'kg')).toBe('950 kg');
  });
});
