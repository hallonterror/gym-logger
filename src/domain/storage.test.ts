import { session, squat } from './fixtures';
import {
  EMPTY_STATE,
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
