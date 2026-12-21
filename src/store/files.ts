import { Directory, File, Paths } from 'expo-file-system';

import {
  AppState,
  DEFAULT_DEVICE,
  DeviceSettings,
  EMPTY_STATE,
  legacyDeviceSettings,
  parseDevice,
  serializeDevice,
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
/** Settings for this device only (theme, screen on). Not synced. */
export const deviceFile = () => new File(dir(), 'device.json');

export interface Loaded {
  state: AppState;
  sessions: Session[];
  badLines: number[];
  active: Session | null;
  device: DeviceSettings;
}

export async function load(): Promise<Loaded> {
  dir().create({ idempotent: true, intermediates: true });
  const sf = stateFile();
  const stateText = sf.exists ? await sf.text() : null;
  const state = stateText ? parseState(stateText) : EMPTY_STATE;
  const lf = sessionsFile();
  const { sessions, badLines } = lf.exists
    ? parseSessions(await lf.text())
    : { sessions: [], badLines: [] };
  const af = activeFile();
  const active = af.exists ? (JSON.parse(await af.text()) as Session) : null;
  const df = deviceFile();
  const device = df.exists
    ? parseDevice(await df.text())
    : { ...DEFAULT_DEVICE, ...(stateText ? legacyDeviceSettings(stateText) : {}) };
  return { state, sessions, badLines, active, device };
}

/** Writes to a temp file first so a crash mid-write can't leave a half file. */
function writeAtomically(target: File, text: string) {
  const tmp = new File(dir(), `${target.name}.tmp`);
  if (tmp.exists) tmp.delete();
  tmp.create();
  tmp.writeSync(text);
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

export function saveDevice(device: DeviceSettings) {
  writeAtomically(deviceFile(), serializeDevice(device));
}
