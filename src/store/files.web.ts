// Web build (used for quick previews): same API as files.ts, backed by localStorage.
import {
  EMPTY_STATE,
  parseSessions,
  parseState,
  serializeSessions,
  serializeState,
  AppState,
} from '@/domain/storage';
import { Session } from '@/domain/types';
import type { Loaded } from './files';

const STATE_KEY = 'gym-logger/state.json';
const SESSIONS_KEY = 'gym-logger/sessions.jsonl';

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the preview still works in memory.
  }
}

export async function load(): Promise<Loaded> {
  const stateText = read(STATE_KEY);
  const sessionsText = read(SESSIONS_KEY);
  const { sessions, badLines } = sessionsText
    ? parseSessions(sessionsText)
    : { sessions: [], badLines: [] };
  return { state: stateText ? parseState(stateText) : EMPTY_STATE, sessions, badLines };
}

export function saveState(state: AppState) {
  write(STATE_KEY, serializeState(state));
}

export function saveSessions(sessions: readonly Session[]) {
  write(SESSIONS_KEY, serializeSessions(sessions));
}
