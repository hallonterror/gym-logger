import { newId } from './id';
import { Exercise } from './types';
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
