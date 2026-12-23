import { calculateVolume, estimateOneRepMax, percentageChange } from '../src/domain/progress';

describe('strength progression calculations', () => {
  test('calculates Epley estimated one-rep max', () => {
    expect(estimateOneRepMax(60, 10)).toBe(80);
  });

  test('uses the actual weight for a single rep', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  test('rejects invalid one-rep max inputs', () => {
    expect(() => estimateOneRepMax(-1, 5)).toThrow();
    expect(() => estimateOneRepMax(50, 0)).toThrow();
  });

  test('calculates total training volume across sets', () => {
    expect(calculateVolume([{ weight: 50, reps: 10 }, { weight: 55, reps: 8 }])).toBe(940);
  });

  test('calculates percentage progression', () => {
    expect(percentageChange(80, 88)).toBe(10);
  });

  test('handles a zero baseline', () => {
    expect(percentageChange(0, 40)).toBe(100);
  });
});