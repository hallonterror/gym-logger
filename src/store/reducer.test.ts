import { squat } from '@/domain/fixtures';
import { EMPTY_STATE } from '@/domain/storage';
import { kg } from '@/domain/weight';
import { reducer } from './reducer';

describe('reducer', () => {
  it('adds, updates and deletes exercises', () => {
    let s = reducer(EMPTY_STATE, { type: 'saveExercise', exercise: squat });
    expect(s.exercises).toEqual([squat]);
    s = reducer(s, { type: 'saveExercise', exercise: { ...squat, weight: kg(70) } });
    expect(s.exercises).toHaveLength(1);
    expect(s.exercises[0].weight).toBe(kg(70));
    s = reducer(s, { type: 'deleteExercise', id: squat.id });
    expect(s.exercises).toEqual([]);
  });

  it('removes a deleted exercise from workouts', () => {
    const s = reducer(
      {
        ...EMPTY_STATE,
        exercises: [squat],
        workouts: [
          {
            id: 'A',
            name: 'A',
            position: 0,
            exercises: [{ exerciseId: squat.id, sets: 5, reps: 5 }],
          },
        ],
      },
      { type: 'deleteExercise', id: squat.id },
    );
    expect(s.workouts[0].exercises).toEqual([]);
  });

  it('merges settings', () => {
    expect(
      reducer(EMPTY_STATE, { type: 'updateSettings', settings: { unit: 'lb' } }).settings.unit,
    ).toBe('lb');
  });
});
