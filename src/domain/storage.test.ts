import { session, squat } from './fixtures';
import { finishedNewestFirst } from './schedule';
import {
  DEFAULT_DEVICE,
  deletedSession,
  EMPTY_STATE,
  legacyDeviceSettings,
  parseDevice,
  serializeDevice,
  FormatError,
  mergeSessions,
  parseSessions,
  parseState,
  serializeSessions,
  serializeState,
} from './storage';

describe('state.json', () => {
  it('round-trips', () => {
    const state = { ...EMPTY_STATE, exercises: [squat] };
    expect(parseState(serializeState(state))).toEqual(state);
    expect(JSON.parse(serializeState(state)).format).toBe(1);
  });

  it('fills in defaults for missing fields', () => {
    expect(parseState('{}')).toEqual(EMPTY_STATE);
    expect(parseState('{"settings":{"unit":"lb"}}').settings.unit).toBe('lb');
  });

  it('refuses garbage and newer formats', () => {
    expect(() => parseState('nope')).toThrow(FormatError);
    expect(() => parseState('[]')).toThrow(FormatError);
    expect(() => parseState('{"format":99}')).toThrow(/format 99/);
  });
});

describe('sessions.jsonl', () => {
  const a = session('a', 'A', '2026-12-01T10:00:00Z', ['done']);
  const b = session('b', 'B', '2026-12-03T10:00:00Z', ['failed']);

  it('writes one session per line and reads them back', () => {
    const text = serializeSessions([a, b]);
    expect(text.trim().split('\n')).toHaveLength(2);
    expect(parseSessions(text)).toEqual({ sessions: [a, b], badLines: [] });
    expect(serializeSessions([])).toBe('');
  });

  it('skips unreadable lines and reports them', () => {
    const text = `${JSON.stringify(a)}\n{broken\n\n{"no":"id"}\n${JSON.stringify(b)}\n`;
    expect(parseSessions(text)).toEqual({ sessions: [a, b], badLines: [2, 4] });
  });

  it('merges two copies by id, oldest first, preferring finished sessions', () => {
    const open = { ...b, finishedAt: undefined };
    expect(mergeSessions([b], [a, b]).map((s) => s.id)).toEqual(['a', 'b']);
    expect(mergeSessions([open], [b])[0]).toBe(b);
    expect(mergeSessions([b], [open])[0]).toBe(b);
  });
});

describe('device settings', () => {
  it('round-trips and falls back to defaults for junk', () => {
    const device = { theme: 'monokai' as const, keepScreenOn: true };
    expect(parseDevice(serializeDevice(device))).toEqual(device);
    expect(parseDevice('nope')).toEqual(DEFAULT_DEVICE);
    expect(parseDevice('{"theme":"neon","keepScreenOn":"yes"}')).toEqual(DEFAULT_DEVICE);
  });

  it('carries over theme and screen-on from older state.json files', () => {
    const old = JSON.stringify({ settings: { unit: 'kg', theme: 'black', keepScreenOn: true } });
    expect(legacyDeviceSettings(old)).toEqual({ theme: 'black', keepScreenOn: true });
    expect(legacyDeviceSettings('{}')).toEqual({});
  });

  it('keeps them out of the shared settings', () => {
    const old = JSON.stringify({ settings: { unit: 'lb', theme: 'black', keepScreenOn: true } });
    expect(parseState(old).settings).toEqual({
      unit: 'lb',
      updatedAt: EMPTY_STATE.settings.updatedAt,
    });
  });
});

describe('deleting sessions', () => {
  const a = session('a', 'A', '2026-12-01T10:00:00Z', ['done']);
  const gone = deletedSession(a, '2026-12-19T10:00:00.000Z');

  it('keeps only a marker without the exercises', () => {
    expect(gone).toMatchObject({ id: 'a', entries: [], deletedAt: '2026-12-19T10:00:00.000Z' });
    expect(parseSessions(serializeSessions([gone])).sessions).toEqual([gone]);
  });

  it('wins over the undeleted copy from another device, both ways', () => {
    expect(mergeSessions([a], [gone])).toEqual([gone]);
    expect(mergeSessions([gone], [a])).toEqual([gone]);
  });

  it('is left out of the log and everything computed from it', () => {
    const b = session('b', 'B', '2026-12-03T10:00:00Z', ['done']);
    expect(finishedNewestFirst([gone, b]).map((s) => s.id)).toEqual(['b']);
  });
});
