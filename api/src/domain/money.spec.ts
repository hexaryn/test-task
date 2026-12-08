import { formatMajor, percentOfMinor, roundHalfUp, vatFromNetMinor } from './money';

describe('money helpers', () => {
  it('rounds half up', () => {
    expect(roundHalfUp(1.5)).toBe(2);
    expect(roundHalfUp(1.4)).toBe(1);
    expect(roundHalfUp(-1.5)).toBe(-2);
  });

  it('calculates percentage of minor units', () => {
    expect(percentOfMinor(32900, 10)).toBe(3290);
    expect(percentOfMinor(100, 15)).toBe(15);
  });

  it('calculates VAT from net using basis points', () => {
    expect(vatFromNetMinor(10000, 2000)).toBe(2000);
    expect(vatFromNetMinor(10000, 2300)).toBe(2300);
    expect(vatFromNetMinor(29610, 2000)).toBe(5922);
  });

  it('formats major units', () => {
    expect(formatMajor(1050, 'GBP')).toBe('£10.50');
    expect(formatMajor(1050, 'EUR')).toBe('€10.50');
  });
});
