import { applyDeload, deloadSuggestions } from './deload';
import { session, squat } from './fixtures';
import { startSession } from './session';
import { Workout } from './types';
import { fromGrams, toGrams } from './units';
import { kg } from './weight';

const bench = { ...squat, id: 'bench', name: 'Bench', weight: kg(50) };
const workout: Workout = {
  id: 'A',
  name: 'A',
  position: 0,
  updatedAt: '2026-11-01T00:00:00.000Z',
  exercises: [
    { exerciseId: 'squat', sets: 5, reps: 5 },
    { exerciseId: 'bench', sets: 5, reps: 5 },
  ],
};
const now = new Date('2026-12-19T10:00:00.000Z');

describe('deload', () => {
  it('suggests lower weights only for exercises not done for over two weeks', () => {
    const sessions = [
      session('old', 'A', '2026-11-20T10:00:00.000Z', ['done']), // squat, 29 days ago
      session('recent', 'A', '2026-12-15T10:00:00.000Z', ['done'], kg(50), 'bench'),
    ];
    expect(deloadSuggestions(workout, [squat, bench], sessions, now)).toEqual([
      { exerciseId: 'squat', from: kg(60), to: kg(47.5), days: 29 },
    ]);
  });

  it('suggests nothing for exercises never done', () => {
    expect(deloadSuggestions(workout, [squat, bench], [], now)).toEqual([]);
  });

  it('rounds to the exercise increment, also in pounds', () => {
    const lbSquat = { ...squat, weight: toGrams(135, 'lb'), increment: toGrams(5, 'lb') };
    const sessions = [session('old', 'A', '2026-12-01T10:00:00.000Z', ['done'])];
    const [s] = deloadSuggestions(workout, [lbSquat], sessions, now);
    expect(fromGrams(s.to, 'lb')).toBe(120);
  });

  it('applies suggestions to a new session', () => {
    const started = startSession(workout, [squat, bench], now);
    const deloaded = applyDeload(started, [
      { exerciseId: 'squat', from: kg(60), to: kg(52.5), days: 20 },
    ]);
    expect(deloaded.entries.map((e) => e.weight)).toEqual([kg(52.5), kg(50)]);
  });
});
