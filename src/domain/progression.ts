import { Exercise, Session, SessionEntry, SetResult, SetState } from './types';
import { Grams } from './weight';

/** Tapping a set: pending → done → failed → pending. Success is the default. */
export function nextSetState(state: SetState): SetState {
  switch (state) {
    case 'pending':
      return 'done';
    case 'done':
      return 'failed';
    case 'failed':
      return 'pending';
  }
}

/** True when every set was completed and none failed. */
export function isEntrySuccessful(entry: SessionEntry): boolean {
  return entry.sets.length > 0 && entry.sets.every((s) => s.state === 'done');
}

/**
 * The exercise's weight for next time: the weight used in this session, plus the
 * increment if every set succeeded. Using the session's weight (not the stored
 * one) means a deload or a manual change in the gym carries forward.
 */
export function nextWeight(exercise: Exercise, entry: SessionEntry): Grams {
  return entry.weight + (isEntrySuccessful(entry) ? exercise.increment : 0);
}

/** Applies progression for every exercise in a finished session. */
export function applyProgression(
  exercises: readonly Exercise[],
  session: Session,
): Exercise[] {
  const entries = new Map(session.entries.map((e) => [e.exerciseId, e]));
  return exercises.map((exercise) => {
    const entry = entries.get(exercise.id);
    if (!entry || entry.sets.every((s) => s.state === 'pending')) return exercise;
    return { ...exercise, weight: nextWeight(exercise, entry) };
  });
}

const repsOf = (set: SetResult) => set.repsDone ?? set.reps;

/** Σ weight × reps over completed sets (in gram-reps). */
export function entryVolume(entry: SessionEntry): Grams {
  return entry.sets
    .filter((s) => s.state === 'done')
    .reduce((sum, s) => sum + entry.weight * repsOf(s), 0);
}

export function sessionVolume(session: Session): Grams {
  return session.entries.reduce((sum, e) => sum + entryVolume(e), 0);
}
