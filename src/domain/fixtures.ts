import { Exercise, Session, SetState } from './types';
import { kg } from './weight';

export const squat: Exercise = {
  id: 'squat',
  name: 'Squat',
  weight: kg(60),
  increment: kg(2.5),
  equipment: 'barbell',
  barWeight: kg(20),
  note: '',
  defaultSets: 5,
  defaultReps: 5,
  restSeconds: 180,
  updatedAt: '2026-12-01T00:00:00.000Z',
};

export function session(
  id: string,
  workoutId: string,
  startedAt: string,
  states: SetState[],
  weight = kg(60),
  exerciseId = 'squat',
): Session {
  return {
    id,
    workoutId,
    startedAt,
    finishedAt: startedAt,
    entries: [{ exerciseId, weight, sets: states.map((state) => ({ state, reps: 5 })) }],
  };
}
