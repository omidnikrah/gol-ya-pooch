import { getShurFrequency } from './music';

describe('getShurFrequency', () => {
  it('wraps degrees into octaves in both directions', () => {
    expect(getShurFrequency(0)).toBeCloseTo(293.66);
    expect(getShurFrequency(7)).toBeCloseTo(587.32);
    expect(getShurFrequency(-7)).toBeCloseTo(146.83);
    expect(getShurFrequency(-1)).toBeCloseTo(getShurFrequency(6) / 2);
  });

  it('keeps the neutral second between a semitone and a whole tone', () => {
    const cents = 1200 * Math.log2(getShurFrequency(1) / getShurFrequency(0));
    expect(cents).toBeCloseTo(150);
  });
});
