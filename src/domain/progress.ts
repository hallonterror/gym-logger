import { exerciseHistory, HistoryPoint } from './log';
import { sessionVolume } from './progression';
import { finishedNewestFirst } from './schedule';
import { Exercise, Session } from './types';
import { Grams } from './weight';

export type Range = 'month' | 'quarter' | 'year' | 'all';

export const RANGES: { value: Range; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: '3 months' },
  { value: 'year', label: 'Year' },
  { value: 'all', label: 'All' },
];

/** How a range is split into bars. */
export type Granularity = 'workout' | 'week' | 'month';

export function granularity(range: Range): Granularity {
  return range === 'month' ? 'workout' : range === 'quarter' ? 'week' : 'month';
}

const DAY_MS = 86_400_000;

/** Start of the range, or undefined for "all". */
export function rangeStart(range: Range, now: Date): Date | undefined {
  switch (range) {
    case 'month':
      return new Date(now.getTime() - 30 * DAY_MS);
    case 'quarter':
      return new Date(now.getTime() - 91 * DAY_MS);
    case 'year':
      return new Date(now.getTime() - 365 * DAY_MS);
    case 'all':
      return undefined;
  }
}

export function inRange(iso: string, range: Range, now: Date): boolean {
  const start = rangeStart(range, now);
  return !start || new Date(iso).getTime() >= start.getTime();
}

function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // back to Monday
  return d;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export interface Bucket {
  /** Start of the bar: the workout's time, or the first day of its week/month (local). */
  start: Date;
  volume: Grams;
  workouts: number;
}

/**
 * Volume over a range as bars: one per workout (month), per week (3 months)
 * or per month (year, all). Weeks and months without workouts are included
 * as empty bars, so gaps show.
 */
export function volumeBuckets(sessions: readonly Session[], range: Range, now: Date): Bucket[] {
  const finished = finishedNewestFirst(sessions)
    .filter((s) => inRange(s.startedAt, range, now))
    .reverse();
  const kind = granularity(range);
  if (kind === 'workout') {
    return finished.map((s) => ({
      start: new Date(s.startedAt),
      volume: sessionVolume(s),
      workouts: 1,
    }));
  }

  const startOf = kind === 'week' ? startOfWeek : startOfMonth;
  const step = (d: Date) =>
    kind === 'week'
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)
      : new Date(d.getFullYear(), d.getMonth() + 1, 1);

  const from = rangeStart(range, now) ?? (finished[0] ? new Date(finished[0].startedAt) : now);
  const buckets: Bucket[] = [];
  for (let d = startOf(from); d.getTime() <= now.getTime(); d = step(d)) {
    buckets.push({ start: d, volume: 0, workouts: 0 });
  }
  for (const s of finished) {
    const key = startOf(new Date(s.startedAt)).getTime();
    const bucket = buckets.find((b) => b.start.getTime() === key);
    if (bucket) {
      bucket.volume += sessionVolume(s);
      bucket.workouts += 1;
    }
  }
  return buckets;
}

export interface ExerciseProgress {
  exercise: Exercise;
  /** Logged workouts with this exercise within the range, oldest first. */
  points: HistoryPoint[];
  /** Current weight minus the first weight logged in the range. */
  change?: Grams;
}

/** Every exercise with its history in the range, most recently done first. */
export function exerciseProgress(
  exercises: readonly Exercise[],
  sessions: readonly Session[],
  range: Range,
  now: Date,
): ExerciseProgress[] {
  return exercises
    .map((exercise) => {
      const points = exerciseHistory(sessions, exercise.id).filter((p) =>
        inRange(p.at, range, now),
      );
      return {
        exercise,
        points,
        change: points.length > 0 ? exercise.weight - points[0].weight : undefined,
      };
    })
    .sort((a, b) => {
      const last = (p: ExerciseProgress) => p.points[p.points.length - 1]?.at ?? '';
      return last(b).localeCompare(last(a)) || a.exercise.name.localeCompare(b.exercise.name);
    });
}
