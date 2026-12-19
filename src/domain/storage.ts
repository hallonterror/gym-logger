import { Exercise, Session, Workout } from './types';
import { Unit } from './units';

/** Bump when the shape of state.json or a sessions.jsonl line changes. */
export const FORMAT_VERSION = 1;

/** Settings shared by all devices (in state.json, synced). */
export interface Settings {
  unit: Unit;
  /** ISO timestamp of the last settings change, for merging. */
  updatedAt: string;
}

export type ThemeSetting = 'system' | 'light' | 'sand' | 'dark' | 'black' | 'monokai';

/** Settings for this device only (device.json, never synced). */
export interface DeviceSettings {
  /** Colour theme, or 'system' to follow the phone's light/dark mode. */
  theme: ThemeSetting;
  /** Keep the screen on during a workout. */
  keepScreenOn: boolean;
}

export const DEFAULT_DEVICE: DeviceSettings = { theme: 'light', keepScreenOn: false };

const THEME_VALUES: readonly ThemeSetting[] = [
  'system',
  'light',
  'sand',
  'dark',
  'black',
  'monokai',
];

/** Reads device settings from any object, keeping only valid values. */
function pickDevice(raw: Record<string, unknown>): Partial<DeviceSettings> {
  const picked: Partial<DeviceSettings> = {};
  if (THEME_VALUES.includes(raw.theme as ThemeSetting)) picked.theme = raw.theme as ThemeSetting;
  if (typeof raw.keepScreenOn === 'boolean') picked.keepScreenOn = raw.keepScreenOn;
  return picked;
}

export function serializeDevice(device: DeviceSettings): string {
  return JSON.stringify(device, null, 2) + '\n';
}

/** Parses device.json; anything missing or unreadable falls back to defaults. */
export function parseDevice(text: string): DeviceSettings {
  try {
    const raw: unknown = JSON.parse(text);
    return { ...DEFAULT_DEVICE, ...(isObject(raw) ? pickDevice(raw) : {}) };
  } catch {
    return DEFAULT_DEVICE;
  }
}

/**
 * Device settings that older versions kept in state.json's settings. Used once,
 * on a device without device.json, so the user's choice carries over.
 */
export function legacyDeviceSettings(stateText: string): Partial<DeviceSettings> {
  try {
    const raw: unknown = JSON.parse(stateText);
    return isObject(raw) && isObject(raw.settings) ? pickDevice(raw.settings) : {};
  } catch {
    return {};
  }
}

export interface AppState {
  settings: Settings;
  exercises: Exercise[];
  workouts: Workout[];
}

export const EMPTY_STATE: AppState = {
  settings: { unit: 'kg', updatedAt: '1970-01-01T00:00:00.000Z' },
  exercises: [],
  workouts: [],
};

export class FormatError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Items written before timestamps existed count as changed at the epoch. */
function withTimestamps(value: unknown): unknown[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) =>
    isObject(item) && typeof item.updatedAt !== 'string'
      ? { ...item, updatedAt: EMPTY_STATE.settings.updatedAt }
      : item,
  );
}

export function serializeState(state: AppState): string {
  return JSON.stringify({ format: FORMAT_VERSION, ...state }, null, 2) + '\n';
}

/** Parses state.json. Missing fields fall back to defaults; a newer format is refused. */
export function parseState(text: string): AppState {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    throw new FormatError(`state.json is not valid JSON: ${(e as Error).message}`);
  }
  if (!isObject(raw)) throw new FormatError('state.json must hold an object');
  const format = typeof raw.format === 'number' ? raw.format : 1;
  if (format > FORMAT_VERSION) {
    throw new FormatError(
      `state.json has format ${format}; this app reads up to ${FORMAT_VERSION}`,
    );
  }
  // Only shared settings; older files also held device settings, which are dropped here.
  const settings = isObject(raw.settings) ? raw.settings : {};
  return {
    settings: {
      unit: settings.unit === 'lb' ? 'lb' : 'kg',
      updatedAt:
        typeof settings.updatedAt === 'string'
          ? settings.updatedAt
          : EMPTY_STATE.settings.updatedAt,
    },
    exercises: withTimestamps(raw.exercises) as Exercise[],
    workouts: withTimestamps(raw.workouts) as Workout[],
  };
}

export function serializeSessions(sessions: readonly Session[]): string {
  return sessions.map((s) => JSON.stringify(s)).join('\n') + (sessions.length ? '\n' : '');
}

export interface ParsedSessions {
  sessions: Session[];
  /** 1-based line numbers that could not be read; they are skipped, not fatal. */
  badLines: number[];
}

export function parseSessions(text: string): ParsedSessions {
  const sessions: Session[] = [];
  const badLines: number[] = [];
  text.split('\n').forEach((line, i) => {
    if (line.trim() === '') return;
    try {
      const value = JSON.parse(line);
      if (isObject(value) && typeof value.id === 'string' && Array.isArray(value.entries)) {
        sessions.push(value as unknown as Session);
      } else {
        badLines.push(i + 1);
      }
    } catch {
      badLines.push(i + 1);
    }
  });
  return { sessions, badLines };
}

/**
 * Union of two session lists by id, oldest first. If both have the same id, a
 * deleted one wins (deletion is final), then the finished one, or the one
 * finished later.
 */
export function mergeSessions(a: readonly Session[], b: readonly Session[]): Session[] {
  const byId = new Map<string, Session>();
  const rank = (s: Session) => `${s.deletedAt ? 1 : 0}${s.finishedAt ?? ''}`;
  for (const s of [...a, ...b]) {
    const existing = byId.get(s.id);
    if (!existing || rank(s) > rank(existing)) byId.set(s.id, s);
  }
  return [...byId.values()].sort((x, y) => x.startedAt.localeCompare(y.startedAt));
}

/**
 * A deleted session: only what's needed to keep it deleted on every device.
 * Its exercises are dropped, so nothing of it remains in the log file.
 */
export function deletedSession(session: Session, at: string): Session {
  return {
    id: session.id,
    workoutId: session.workoutId,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    entries: [],
    deletedAt: at,
  };
}
