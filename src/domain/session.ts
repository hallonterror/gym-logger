import { newId } from './id';
import { nextSetState } from './progression';
import { Exercise, Id, Session, SetState, Workout } from './types';
import { Grams } from './weight';

/** A new session for a workout, using each exercise's current weight. */
export function startSession(
  workout: Workout,
  exercises: readonly Exercise[],
  now: Date = new Date(),
): Session {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  return {
    id: newId(now),
    workoutId: workout.id,
    startedAt: now.toISOString(),
    entries: workout.exercises
      .filter((x) => byId.has(x.exerciseId))
      .map((x) => ({
        exerciseId: x.exerciseId,
        weight: byId.get(x.exerciseId)!.weight,
        sets: Array.from({ length: x.sets }, () => ({
          state: 'pending' as SetState,
          reps: x.reps,
        })),
      })),
  };
}

/** Taps set `setIndex` of exercise `exerciseId`: pending → done → failed → pending. */
export function tapSet(session: Session, exerciseId: Id, setIndex: number): Session {
  return {
    ...session,
    entries: session.entries.map((e) =>
      e.exerciseId !== exerciseId
        ? e
        : {
            ...e,
            sets: e.sets.map((s, i) =>
              i === setIndex ? { ...s, state: nextSetState(s.state) } : s,
            ),
          },
    ),
  };
}

/** Changes the weight used for one exercise in this session. */
export function setEntryWeight(session: Session, exerciseId: Id, weight: Grams): Session {
  return {
    ...session,
    entries: session.entries.map((e) =>
      e.exerciseId === exerciseId ? { ...e, weight: Math.max(0, weight) } : e,
    ),
  };
}

export function pendingSets(session: Session): number {
  return session.entries.reduce(
    (n, e) => n + e.sets.filter((s) => s.state === 'pending').length,
    0,
  );
}

export function finishSession(session: Session, now: Date = new Date()): Session {
  return { ...session, finishedAt: now.toISOString() };
}
