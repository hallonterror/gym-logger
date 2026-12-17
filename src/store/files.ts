import { Directory, File, Paths } from 'expo-file-system';

import {
  AppState,
  EMPTY_STATE,
  parseSessions,
  parseState,
  serializeSessions,
  serializeState,
} from '@/domain/storage';
import { Session } from '@/domain/types';

const dir = () => new Directory(Paths.document, 'gym-logger');
export const stateFile = () => new File(dir(), 'state.json');
export const sessionsFile = () => new File(dir(), 'sessions.jsonl');

export interface Loaded {
  state: AppState;
  sessions: Session[];
  badLines: number[];
}

export async function load(): Promise<Loaded> {
  dir().create({ idempotent: true, intermediates: true });
  const sf = stateFile();
  const state = sf.exists ? parseState(await sf.text()) : EMPTY_STATE;
  const lf = sessionsFile();
  const { sessions, badLines } = lf.exists
    ? parseSessions(await lf.text())
    : { sessions: [], badLines: [] };
  return { state, sessions, badLines };
}

/** Writes to a temp file first so a crash mid-write can't leave a half file. */
function writeAtomically(target: File, text: string) {
  const tmp = new File(dir(), `${target.name}.tmp`);
  if (tmp.exists) tmp.delete();
  tmp.create();
  tmp.write(text);
  if (target.exists) target.delete();
  tmp.move(target);
}

export function saveState(state: AppState) {
  writeAtomically(stateFile(), serializeState(state));
}

export function saveSessions(sessions: readonly Session[]) {
  writeAtomically(sessionsFile(), serializeSessions(sessions));
}
