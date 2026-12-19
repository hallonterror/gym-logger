import { Id, Session, Workout } from './types';
import { Grams, kg, roundDownTo } from './weight';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface DeloadRule {
  /** No deload until this many days have passed since the exercise was last done. */
  thresholdDays: number;
  /** Fraction taken off per period past the threshold. */
  percentPerPeriod: number;
  periodDays: number;
  /** Never go below this fraction of the current weight. */
  floor: number;
  /** Suggested weights are rounded down to this step. */
  roundTo: Grams;
}

export const DEFAULT_DELOAD: DeloadRule = {
  thresholdDays: 14,
  percentPerPeriod: 0.1,
  periodDays: 14,
  floor: 0.5,
  roundTo: kg(2.5),
};

export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / DAY_MS);
}

/**
 * Suggested weight after a break, or `undefined` if no deload is needed.
 * Past the threshold, takes off `percentPerPeriod` for each started period.
 */
export function suggestDeload(
  weight: Grams,
  lastDone: Date | undefined,
  now: Date,
  rule: DeloadRule = DEFAULT_DELOAD,
): Grams | undefined {
  if (!lastDone) return undefined;
  const days = daysBetween(lastDone, now);
  if (days <= rule.thresholdDays) return undefined;
  const periods = Math.ceil((days - rule.thresholdDays) / rule.periodDays);
  const factor = Math.max(rule.floor, 1 - rule.percentPerPeriod * periods);
  const suggested = roundDownTo(weight * factor, rule.roundTo);
  return suggested < weight ? suggested : undefined;
}

/** Finished sessions that haven't been deleted, newest first. */
export function finishedNewestFirst(sessions: readonly Session[]): Session[] {
  return sessions
    .filter((s) => s.finishedAt && !s.deletedAt)
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** When an exercise was last done in a finished session. */
export function lastDone(exerciseId: Id, sessions: readonly Session[]): Date | undefined {
  const session = finishedNewestFirst(sessions).find((s) =>
    s.entries.some((e) => e.exerciseId === exerciseId && e.sets.some((x) => x.state !== 'pending')),
  );
  return session ? new Date(session.startedAt) : undefined;
}

/** The next workout in the rotation: the one after the last finished workout. */
export function nextWorkout(
  workouts: readonly Workout[],
  sessions: readonly Session[],
): Workout | undefined {
  const ordered = workouts.slice().sort((a, b) => a.position - b.position);
  if (ordered.length === 0) return undefined;
  const last = finishedNewestFirst(sessions)[0];
  const index = last ? ordered.findIndex((w) => w.id === last.workoutId) : -1;
  return ordered[(index + 1) % ordered.length];
}
