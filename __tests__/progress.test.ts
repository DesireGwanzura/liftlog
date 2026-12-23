import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateVolume, estimateOneRepMax, percentageChange } from '../src/domain/progress';

test('calculates Epley estimated one-rep max', () => {
  assert.equal(estimateOneRepMax(60, 10), 80);
});

test('uses the actual weight for a single rep', () => {
  assert.equal(estimateOneRepMax(100, 1), 100);
});

test('rejects invalid one-rep max inputs', () => {
  assert.throws(() => estimateOneRepMax(-1, 5));
  assert.throws(() => estimateOneRepMax(50, 0));
  assert.throws(() => estimateOneRepMax(50, 2.5));
});

test('calculates total training volume across sets', () => {
  assert.equal(calculateVolume([{ weight: 50, reps: 10 }, { weight: 55, reps: 8 }]), 940);
  assert.throws(() => calculateVolume([{ weight: 50, reps: 2.5 }]));
});

test('calculates percentage progression', () => {
  assert.equal(percentageChange(80, 88), 10);
});

test('handles a zero baseline', () => {
  assert.equal(percentageChange(0, 40), 100);
  assert.throws(() => percentageChange(-1, 40));
});
