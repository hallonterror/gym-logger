import { DEFAULT_DELOAD, daysBetween, lastDone, suggestDeload } from './schedule';
import { Exercise, Id, Session, Workout } from './types';
import { Grams } from './weight';

export interface DeloadSuggestion {
  exerciseId: Id;
  from: Grams;
  to: Grams;
  /** Days since the exercise was last done. */
  days: number;
}

/**
 * Lower weights for the exercises in `workout` that haven't been done for a
 * while. Weights are rounded down to the exercise's own increment, so they
 * stay loadable with the same plates.
 */
export function deloadSuggestions(
  workout: Workout,
  exercises: readonly Exercise[],
  sessions: readonly Session[],
  now: Date = new Date(),
): DeloadSuggestion[] {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  return workout.exercises.flatMap(({ exerciseId }) => {
    const exercise = byId.get(exerciseId);
    if (!exercise || exercise.weight <= 0) return [];
    const last = lastDone(exerciseId, sessions);
    const to = suggestDeload(exercise.weight, last, now, {
      ...DEFAULT_DELOAD,
      roundTo: exercise.increment > 0 ? exercise.increment : DEFAULT_DELOAD.roundTo,
    });
    return to === undefined || !last
      ? []
      : [{ exerciseId, from: exercise.weight, to, days: daysBetween(last, now) }];
  });
}

/** Uses the suggested weights in a freshly started session. */
export function applyDeload(session: Session, suggestions: readonly DeloadSuggestion[]): Session {
  const to = new Map(suggestions.map((s) => [s.exerciseId, s.to]));
  return {
    ...session,
    entries: session.entries.map((e) =>
      to.has(e.exerciseId) ? { ...e, weight: to.get(e.exerciseId)! } : e,
    ),
  };
}
