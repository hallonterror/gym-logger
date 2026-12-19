import { squat } from '@/domain/fixtures';
import { AppState, EMPTY_STATE } from '@/domain/storage';
import { Workout } from '@/domain/types';
import { EPOCH, live } from '@/domain/sync';
import { kg } from '@/domain/weight';
import { reducer, rotation } from './reducer';

const at = '2026-12-17T20:00:00.000Z';

describe('reducer', () => {
  it('adds and updates exercises, stamping the change time', () => {
    let s = reducer(EMPTY_STATE, { type: 'saveExercise', exercise: squat, at });
    expect(s.exercises).toEqual([{ ...squat, updatedAt: at }]);
    s = reducer(s, { type: 'saveExercise', exercise: { ...squat, weight: kg(70) }, at });
    expect(s.exercises).toHaveLength(1);
    expect(s.exercises[0].weight).toBe(kg(70));
  });

  it('deletes by leaving a tombstone', () => {
    let s = reducer(EMPTY_STATE, { type: 'saveExercise', exercise: squat });
    s = reducer(s, { type: 'deleteExercise', id: squat.id, at });
    expect(s.exercises[0]).toMatchObject({ id: squat.id, deletedAt: at, updatedAt: at });
    expect(live(s.exercises)).toEqual([]);
  });

  it('removes a deleted exercise from workouts and stamps them', () => {
    const s = reducer(
      {
        ...EMPTY_STATE,
        exercises: [squat],
        workouts: [
          {
            id: 'A',
            name: 'A',
            position: 0,
            updatedAt: EPOCH,
            exercises: [{ exerciseId: squat.id, sets: 5, reps: 5 }],
          },
        ],
      },
      { type: 'deleteExercise', id: squat.id, at },
    );
    expect(s.workouts[0]).toMatchObject({ exercises: [], updatedAt: at });
  });

  it('merges settings and stamps them', () => {
    const s = reducer(EMPTY_STATE, { type: 'updateSettings', settings: { unit: 'lb' }, at });
    expect(s.settings).toEqual({ ...EMPTY_STATE.settings, unit: 'lb', updatedAt: at });
  });
});

describe('mergeRemote', () => {
  it('merges a remote copy and returns the same object when nothing changes', () => {
    const local = { ...EMPTY_STATE, exercises: [squat] };
    expect(reducer(local, { type: 'mergeRemote', state: local })).toBe(local);
    const bench = { ...squat, id: 'bench' };
    const merged = reducer(local, {
      type: 'mergeRemote',
      state: { ...EMPTY_STATE, exercises: [bench] },
    });
    expect(merged.exercises.map((e) => e.id)).toEqual(['squat', 'bench']);
  });
});

describe('workouts', () => {
  const w = (id: string, position: number): Workout => ({
    id,
    name: id,
    position,
    exercises: [],
    updatedAt: EPOCH,
  });
  const base = { ...EMPTY_STATE, workouts: [w('A', 0), w('B', 1), w('C', 2)] };
  const order = (s: AppState) => rotation(s).map((x) => x.id);

  it('saves and deletes workouts', () => {
    let s = reducer(EMPTY_STATE, { type: 'saveWorkout', workout: w('A', 0), at });
    expect(s.workouts[0].updatedAt).toBe(at);
    s = reducer(s, { type: 'deleteWorkout', id: 'A', at });
    expect(rotation(s)).toEqual([]);
  });

  it('moves workouts within the rotation', () => {
    expect(order(reducer(base, { type: 'moveWorkout', id: 'C', by: -1, at }))).toEqual([
      'A',
      'C',
      'B',
    ]);
    expect(order(reducer(base, { type: 'moveWorkout', id: 'A', by: 1, at }))).toEqual([
      'B',
      'A',
      'C',
    ]);
  });

  it('ignores moves past either end and stamps only moved workouts', () => {
    expect(reducer(base, { type: 'moveWorkout', id: 'A', by: -1, at })).toBe(base);
    const s = reducer(base, { type: 'moveWorkout', id: 'B', by: 1, at });
    expect(s.workouts.find((x) => x.id === 'A')!.updatedAt).toBe(EPOCH);
    expect(s.workouts.find((x) => x.id === 'B')!.updatedAt).toBe(at);
  });
});

describe('applyProgression', () => {
  it('raises only fully successful exercises and stamps only them', () => {
    const bench = { ...squat, id: 'bench' };
    const state = { ...EMPTY_STATE, exercises: [squat, bench] };
    const session = {
      id: 's',
      workoutId: 'A',
      startedAt: at,
      finishedAt: at,
      entries: [
        { exerciseId: 'squat', weight: squat.weight, sets: [{ state: 'done' as const, reps: 5 }] },
        {
          exerciseId: 'bench',
          weight: bench.weight,
          sets: [{ state: 'failed' as const, reps: 5 }],
        },
      ],
    };
    const next = reducer(state, { type: 'applyProgression', session, at });
    expect(next.exercises[0]).toMatchObject({
      weight: squat.weight + squat.increment,
      updatedAt: at,
    });
    expect(next.exercises[1]).toBe(bench);
  });
});
