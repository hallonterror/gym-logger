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
/** The workout in progress. Local to this device; it is not synced until finished. */
export const activeFile = () => new File(dir(), 'active.json');

export interface Loaded {
  state: AppState;
  sessions: Session[];
  badLines: number[];
  active: Session | null;
}

export async function load(): Promise<Loaded> {
  dir().create({ idempotent: true, intermediates: true });
  const sf = stateFile();
  const state = sf.exists ? parseState(await sf.text()) : EMPTY_STATE;
  const lf = sessionsFile();
  const { sessions, badLines } = lf.exists
    ? parseSessions(await lf.text())
    : { sessions: [], badLines: [] };
  const af = activeFile();
  const active = af.exists ? (JSON.parse(await af.text()) as Session) : null;
  return { state, sessions, badLines, active };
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

export function saveActive(session: Session | null) {
  const file = activeFile();
  if (session) writeAtomically(file, JSON.stringify(session));
  else if (file.exists) file.delete();
}
