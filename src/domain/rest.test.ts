import { squat } from './fixtures';
import {
  extendRest,
  finishSession,
  formatSeconds,
  restRemaining,
  startRest,
  startSession,
  tapSetAndRest,
} from './session';
import { Workout } from './types';

const t0 = new Date('2026-12-18T18:00:00.000Z');
const at = (s: number) => new Date(t0.getTime() + s * 1000);
const workout: Workout = {
  id: 'A',
  name: 'A',
  position: 0,
  updatedAt: t0.toISOString(),
  exercises: [{ exerciseId: 'squat', sets: 3, reps: 5 }],
};

describe('rest timer', () => {
  it('counts down in whole seconds and stops at 0', () => {
    const rest = startRest(90, t0);
    expect(restRemaining(rest, t0)).toBe(90);
    expect(restRemaining(rest, at(0.5))).toBe(90);
    expect(restRemaining(rest, at(89.1))).toBe(1);
    expect(restRemaining(rest, at(200))).toBe(0);
  });

  it('starts when a set is completed, not when reps are counted down', () => {
    let s = startSession(workout, [squat], t0);
    s = tapSetAndRest(s, 'squat', 0, 180, t0);
    expect(s.rest).toEqual({ endsAt: at(180).toISOString(), seconds: 180 });
    const counting = tapSetAndRest(s, 'squat', 0, 180, at(30));
    expect(counting.rest).toBe(s.rest);
    expect(counting.entries[0].sets[0].state).toBe('failed');
    const next = tapSetAndRest(counting, 'squat', 1, 180, at(60));
    expect(next.rest!.endsAt).toBe(at(240).toISOString());
  });

  it('does not start a timer when rest is 0', () => {
    const s = tapSetAndRest(startSession(workout, [squat], t0), 'squat', 0, 0, t0);
    expect(s.rest).toBeUndefined();
  });

  it('can be extended or shortened', () => {
    const rest = startRest(60, t0);
    expect(restRemaining(extendRest(rest, 30, at(10)), at(10))).toBe(80);
    expect(restRemaining(extendRest(rest, -100, at(10)), at(10))).toBe(0);
  });

  it('is not logged with the finished session', () => {
    const s = tapSetAndRest(startSession(workout, [squat], t0), 'squat', 0, 180, t0);
    expect(finishSession(s, at(10)).rest).toBeUndefined();
  });

  it('formats as m:ss', () => {
    expect(formatSeconds(95)).toBe('1:35');
    expect(formatSeconds(5)).toBe('0:05');
  });
});
