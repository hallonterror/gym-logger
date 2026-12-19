// Web build (used for quick previews): same API as files.ts, backed by localStorage.
import {
  DEFAULT_DEVICE,
  DeviceSettings,
  legacyDeviceSettings,
  parseDevice,
  serializeDevice,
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
const ACTIVE_KEY = 'gym-logger/active.json';
const DEVICE_KEY = 'gym-logger/device.json';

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
  const activeText = read(ACTIVE_KEY);
  const deviceText = read(DEVICE_KEY);
  return {
    device: deviceText
      ? parseDevice(deviceText)
      : { ...DEFAULT_DEVICE, ...(stateText ? legacyDeviceSettings(stateText) : {}) },
    state: stateText ? parseState(stateText) : EMPTY_STATE,
    sessions,
    badLines,
    active: activeText ? (JSON.parse(activeText) as Session) : null,
  };
}

export function saveState(state: AppState) {
  write(STATE_KEY, serializeState(state));
}

export function saveSessions(sessions: readonly Session[]) {
  write(SESSIONS_KEY, serializeSessions(sessions));
}

export function saveActive(session: Session | null) {
  if (session) write(ACTIVE_KEY, JSON.stringify(session));
  else {
    try {
      globalThis.localStorage?.removeItem(ACTIVE_KEY);
    } catch {
      // Ignore, as for writes.
    }
  }
}

export function saveDevice(device: DeviceSettings) {
  write(DEVICE_KEY, serializeDevice(device));
}
