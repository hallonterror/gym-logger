import { squat } from '@/domain/fixtures';
import { EMPTY_STATE } from '@/domain/storage';
import { EPOCH, live } from '@/domain/sync';
import { kg } from '@/domain/weight';
import { reducer } from './reducer';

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
    expect(s.settings).toEqual({ unit: 'lb', updatedAt: at });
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
