import { squat } from './fixtures';
import { finishSession, pendingSets, setEntryWeight, startSession, tapSet } from './session';
import { Workout } from './types';
import { kg } from './weight';

const bench = { ...squat, id: 'bench', name: 'Bench', weight: kg(45) };
const workout: Workout = {
  id: 'A',
  name: 'A',
  position: 0,
  updatedAt: '2026-12-01T00:00:00.000Z',
  exercises: [
    { exerciseId: 'squat', sets: 3, reps: 5 },
    { exerciseId: 'bench', sets: 2, reps: 8 },
    { exerciseId: 'deleted', sets: 1, reps: 1 },
  ],
};
const now = new Date('2026-12-18T18:00:00.000Z');

describe('session', () => {
  it('starts with pending sets at the current weights, skipping missing exercises', () => {
    const s = startSession(workout, [squat, bench], now);
    expect(s.workoutId).toBe('A');
    expect(s.startedAt).toBe(now.toISOString());
    expect(s.finishedAt).toBeUndefined();
    expect(s.entries.map((e) => [e.exerciseId, e.weight, e.sets.length])).toEqual([
      ['squat', kg(60), 3],
      ['bench', kg(45), 2],
    ]);
    expect(s.entries[1].sets[0]).toEqual({ state: 'pending', reps: 8 });
    expect(pendingSets(s)).toBe(5);
  });

  it('changes only the tapped set', () => {
    let s = startSession(workout, [squat, bench], now);
    s = tapSet(s, 'squat', 1);
    expect(s.entries[0].sets.map((x) => x.state)).toEqual(['pending', 'done', 'pending']);
    s = tapSet(s, 'squat', 1);
    expect(s.entries[0].sets[1]).toEqual({ state: 'failed', reps: 5, repsDone: 4 });
    expect(s.entries[1].sets.every((x) => x.state === 'pending')).toBe(true);
    expect(pendingSets(s)).toBe(4);
  });

  it('changes the weight for one exercise and never below zero', () => {
    let s = startSession(workout, [squat, bench], now);
    s = setEntryWeight(s, 'bench', kg(47.5));
    expect(s.entries[1].weight).toBe(kg(47.5));
    expect(setEntryWeight(s, 'bench', -5).entries[1].weight).toBe(0);
  });

  it('stamps the finish time', () => {
    const s = finishSession(startSession(workout, [squat], now), now);
    expect(s.finishedAt).toBe(now.toISOString());
  });
});
