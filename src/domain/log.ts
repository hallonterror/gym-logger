import { entryVolume, isEntrySuccessful, sessionVolume } from './progression';
import { finishedNewestFirst } from './schedule';
import { Session, SessionEntry, SetResult } from './types';
import { Grams } from './weight';

/** Reps actually done in a set, or null if it wasn't done. */
export function repsDone(set: SetResult): number | null {
  if (set.state === 'pending') return null;
  return set.state === 'done' ? set.reps : (set.repsDone ?? 0);
}

/** "5 5 5 4 3", with "–" for sets that weren't done. */
export function formatSets(entry: SessionEntry): string {
  return entry.sets.map((s) => repsDone(s) ?? '–').join(' ');
}

export type EntryOutcome = 'success' | 'missed' | 'skipped';

export function entryOutcome(entry: SessionEntry): EntryOutcome {
  if (isEntrySuccessful(entry)) return 'success';
  return entry.sets.every((s) => s.state === 'pending') ? 'skipped' : 'missed';
}

/** Everything lifted in all finished sessions: the overall progress figure. */
export function totalVolume(sessions: readonly Session[]): Grams {
  return finishedNewestFirst(sessions).reduce((sum, s) => sum + sessionVolume(s), 0);
}

export interface HistoryPoint {
  sessionId: string;
  /** ISO start time of the session. */
  at: string;
  weight: Grams;
  outcome: EntryOutcome;
  volume: Grams;
  sets: string;
}

/** One point per finished session that included the exercise, oldest first. Skipped ones are left out. */
export function exerciseHistory(sessions: readonly Session[], exerciseId: string): HistoryPoint[] {
  return finishedNewestFirst(sessions)
    .reverse()
    .flatMap((s) => {
      const entry = s.entries.find((e) => e.exerciseId === exerciseId);
      if (!entry || entryOutcome(entry) === 'skipped') return [];
      return [
        {
          sessionId: s.id,
          at: s.startedAt,
          weight: entry.weight,
          outcome: entryOutcome(entry),
          volume: entryVolume(entry),
          sets: formatSets(entry),
        },
      ];
    });
}
