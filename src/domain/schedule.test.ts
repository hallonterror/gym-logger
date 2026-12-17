import { session } from './fixtures';
import { lastDone, nextWorkout, suggestDeload } from './schedule';
import { EPOCH } from './sync';
import { Workout } from './types';
import { kg } from './weight';

const day = (d: number) => new Date(Date.UTC(2026, 11, d, 10));

describe('suggestDeload', () => {
  it('suggests nothing within the threshold or without history', () => {
    expect(suggestDeload(kg(100), day(1), day(15))).toBeUndefined();
    expect(suggestDeload(kg(100), undefined, day(15))).toBeUndefined();
  });

  it('takes 10 % off per started two-week period past the threshold', () => {
    expect(suggestDeload(kg(100), day(1), day(16))).toBe(kg(90));
    expect(suggestDeload(kg(100), day(1), day(29))).toBe(kg(90));
    expect(suggestDeload(kg(100), day(1), day(30))).toBe(kg(80));
  });

  it('rounds down to the plate step and never goes below the floor', () => {
    expect(suggestDeload(kg(62.5), day(1), day(16))).toBe(kg(55));
    expect(suggestDeload(kg(100), new Date(Date.UTC(2025, 0, 1)), day(1))).toBe(kg(50));
  });
});

describe('rotation', () => {
  const workouts: Workout[] = [
    { id: 'B', name: 'B', position: 1, exercises: [], updatedAt: EPOCH },
    { id: 'A', name: 'A', position: 0, exercises: [], updatedAt: EPOCH },
  ];

  it('starts with the first workout', () => {
    expect(nextWorkout(workouts, [])?.id).toBe('A');
    expect(nextWorkout([], [])).toBeUndefined();
  });

  it('picks the one after the last finished workout, wrapping around', () => {
    const a = session('1', 'A', day(1).toISOString(), ['done']);
    const b = session('2', 'B', day(3).toISOString(), ['done']);
    expect(nextWorkout(workouts, [a])?.id).toBe('B');
    expect(nextWorkout(workouts, [a, b])?.id).toBe('A');
  });

  it('ignores unfinished sessions', () => {
    const a = session('1', 'A', day(1).toISOString(), ['done']);
    const open = { ...session('2', 'B', day(3).toISOString(), ['done']), finishedAt: undefined };
    expect(nextWorkout(workouts, [a, open])?.id).toBe('B');
  });

  it('finds when an exercise was last done', () => {
    const a = session('1', 'A', day(1).toISOString(), ['done']);
    const skipped = session('2', 'B', day(3).toISOString(), ['pending']);
    expect(lastDone('squat', [a, skipped])).toEqual(day(1));
    expect(lastDone('bench', [a])).toBeUndefined();
  });
});
