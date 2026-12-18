import { newId } from './id';
import { Exercise, Workout, WorkoutExercise } from './types';
import { toGrams, Unit } from './units';

/** A new exercise with gym-typical defaults in the user's unit. */
export function newExercise(unit: Unit, name = ''): Exercise {
  const lb = unit === 'lb';
  return {
    id: newId(),
    name,
    weight: toGrams(lb ? 45 : 20, unit),
    increment: toGrams(lb ? 5 : 2.5, unit),
    equipment: 'barbell',
    barWeight: toGrams(lb ? 45 : 20, unit),
    note: '',
    defaultSets: 5,
    defaultReps: 5,
    restSeconds: 180,
    updatedAt: new Date().toISOString(),
  };
}

export function newWorkout(position: number, name = ''): Workout {
  return { id: newId(), name, position, exercises: [], updatedAt: new Date().toISOString() };
}

/** An exercise as it is added to a workout: its default sets × reps. */
export function workoutEntry(exercise: Exercise): WorkoutExercise {
  return { exerciseId: exercise.id, sets: exercise.defaultSets, reps: exercise.defaultReps };
}
