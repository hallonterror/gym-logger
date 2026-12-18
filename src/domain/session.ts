import { newId } from './id';
import { nextSet } from './progression';
import { Exercise, Id, Rest, Session, SetState, Workout } from './types';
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

/** Taps set `setIndex` of exercise `exerciseId` (see nextSet). */
export function tapSet(session: Session, exerciseId: Id, setIndex: number): Session {
  return {
    ...session,
    entries: session.entries.map((e) =>
      e.exerciseId !== exerciseId
        ? e
        : {
            ...e,
            sets: e.sets.map((s, i) => (i === setIndex ? nextSet(s) : s)),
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
  const { rest: _rest, ...logged } = session;
  return { ...logged, finishedAt: now.toISOString() };
}

/**
 * Taps a set and starts a rest of `restSeconds` when the tap completes a set
 * (untouched → done). Further taps that only count down reps leave the timer alone.
 */
export function tapSetAndRest(
  session: Session,
  exerciseId: Id,
  setIndex: number,
  restSeconds: number,
  now: Date = new Date(),
): Session {
  const before = session.entries.find((e) => e.exerciseId === exerciseId)?.sets[setIndex];
  const tapped = tapSet(session, exerciseId, setIndex);
  if (before?.state !== 'pending' || restSeconds <= 0) return tapped;
  return { ...tapped, rest: startRest(restSeconds, now) };
}

export function startRest(seconds: number, now: Date = new Date()): Rest {
  return { endsAt: new Date(now.getTime() + seconds * 1000).toISOString(), seconds };
}

/** Whole seconds left, never below 0. */
export function restRemaining(rest: Rest, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(rest.endsAt).getTime() - now.getTime()) / 1000));
}

/** Adds (or with a negative value, removes) time from the current rest. */
export function extendRest(rest: Rest, seconds: number, now: Date = new Date()): Rest {
  const left = restRemaining(rest, now);
  const next = Math.max(0, left + seconds);
  return {
    endsAt: new Date(now.getTime() + next * 1000).toISOString(),
    seconds: Math.max(rest.seconds, next),
  };
}

/** 95 → "1:35". */
export function formatSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
