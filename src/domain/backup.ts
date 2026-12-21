import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

import { finishedNewestFirst } from './schedule';
import {
  AppState,
  mergeSessions,
  parseSessions,
  parseState,
  serializeSessions,
  serializeState,
} from './storage';
import { live, mergeState } from './sync';
import { Session } from './types';

export const STATE_NAME = 'state.json';
export const SESSIONS_NAME = 'sessions.jsonl';

const README = `Gym Logger backup

state.json      settings, exercises and workouts
sessions.jsonl  one logged workout per line (lines with "deletedAt" are deletions)

Weights are in grams. Import this zip in Gym Logger (Settings > Backup) to
restore it; it is merged with what is already on the phone.
`;

/** gym-logger-2026-12-21.zip (local date). */
export function backupFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `gym-logger-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.zip`;
}

/** A zip with state.json, sessions.jsonl and a short README. */
export function createBackup(state: AppState, sessions: readonly Session[]): Uint8Array {
  return zipSync({
    [STATE_NAME]: strToU8(serializeState(state)),
    [SESSIONS_NAME]: strToU8(serializeSessions(sessions)),
    'README.txt': strToU8(README),
  });
}

export class BackupError extends Error {}

export interface Backup {
  state: AppState;
  sessions: Session[];
  /** Lines of sessions.jsonl that could not be read and were skipped. */
  badLines: number[];
}

/** Reads a backup zip. Files may sit in a folder inside the zip. */
export function readBackup(bytes: Uint8Array): Backup {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new BackupError('This file is not a zip file.');
  }
  const find = (name: string) => {
    const key = Object.keys(files).find((k) => k === name || k.endsWith(`/${name}`));
    return key ? strFromU8(files[key]) : undefined;
  };
  const stateText = find(STATE_NAME);
  const sessionsText = find(SESSIONS_NAME);
  if (stateText === undefined && sessionsText === undefined) {
    throw new BackupError('No Gym Logger data in this zip (state.json or sessions.jsonl).');
  }
  const state = stateText !== undefined ? parseState(stateText) : parseState('{}');
  const { sessions, badLines } =
    sessionsText !== undefined ? parseSessions(sessionsText) : { sessions: [], badLines: [] };
  // De-duplicate with the sync rules, so a deletion marker wins over its workout.
  return { state, sessions: mergeSessions([], sessions), badLines };
}

export interface ImportSummary {
  exercises: number;
  workouts: number;
  /** Logged workouts in the backup that this device doesn't have yet. */
  newSessions: number;
  totalSessions: number;
}

export function summarizeImport(
  current: { state: AppState; sessions: readonly Session[] },
  backup: Backup,
): ImportSummary {
  const known = new Set(current.sessions.map((s) => s.id));
  const logged = finishedNewestFirst(backup.sessions);
  return {
    exercises: live(backup.state.exercises).length,
    workouts: live(backup.state.workouts).length,
    newSessions: logged.filter((s) => !known.has(s.id)).length,
    totalSessions: logged.length,
  };
}

/** The result of importing: the backup merged into the current data, as sync does. */
export function mergeBackup(
  current: { state: AppState; sessions: readonly Session[] },
  backup: Backup,
): { state: AppState; sessions: Session[] } {
  return {
    state: mergeState(current.state, backup.state),
    sessions: mergeSessions(current.sessions, backup.sessions),
  };
}
