export type SetEntry = { weight: number; reps: number };

export function estimateOneRepMax(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight < 0 || !Number.isInteger(reps) || reps <= 0) {
    throw new Error('Weight must be non-negative and reps must be positive.');
  }
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function calculateVolume(sets: SetEntry[]): number {
  return sets.reduce((total, set) => {
    if (!Number.isFinite(set.weight) || !Number.isFinite(set.reps) || set.weight < 0 || !Number.isInteger(set.reps) || set.reps < 0) {
      throw new Error('Set weight and reps must be non-negative numbers.');
    }
    return total + set.weight * set.reps;
  }, 0);
}

export function percentageChange(previous: number, current: number): number {
  if (!Number.isFinite(previous) || !Number.isFinite(current) || previous < 0 || current < 0) {
    throw new Error('Progress values must be finite and non-negative.');
  }
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / previous) * 100;
}

export function formatKg(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}