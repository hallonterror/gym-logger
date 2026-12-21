import { strToU8, zipSync } from 'fflate';

import {
  BackupError,
  backupFileName,
  createBackup,
  mergeBackup,
  readBackup,
  summarizeImport,
} from './backup';
import { session, squat } from './fixtures';
import { deletedSession, EMPTY_STATE, serializeState } from './storage';
import { kg } from './weight';

const a = session('a', 'A', '2026-12-01T10:00:00Z', ['done']);
const b = session('b', 'A', '2026-12-03T10:00:00Z', ['done']);
const state = { ...EMPTY_STATE, exercises: [squat] };

describe('backup', () => {
  it('names the file by local date', () => {
    expect(backupFileName(new Date(2026, 11, 21, 23, 30))).toBe('gym-logger-2026-12-21.zip');
  });

  it('round-trips state and sessions through a zip', () => {
    const backup = readBackup(createBackup(state, [a, b]));
    expect(backup.state).toEqual(state);
    expect(backup.sessions).toEqual([a, b]);
    expect(backup.badLines).toEqual([]);
  });

  it('finds the files inside a folder in the zip', () => {
    const zip = zipSync({ 'export/state.json': strToU8(serializeState(state)) });
    expect(readBackup(zip).state).toEqual(state);
  });

  it('rejects files that are not a backup', () => {
    expect(() => readBackup(strToU8('hello'))).toThrow(BackupError);
    expect(() => readBackup(zipSync({ 'other.txt': strToU8('x') }))).toThrow(/No Gym Logger data/);
  });

  it('summarises what an import adds', () => {
    const backup = readBackup(
      createBackup(state, [a, b, deletedSession(b, '2026-12-05T00:00:00Z')]),
    );
    const summary = summarizeImport({ state: EMPTY_STATE, sessions: [a] }, backup);
    expect(summary).toEqual({ exercises: 1, workouts: 0, newSessions: 0, totalSessions: 1 });
  });

  it('merges into existing data like a sync, so importing twice changes nothing', () => {
    const newer = { ...squat, weight: kg(80), updatedAt: '2026-12-20T00:00:00.000Z' };
    const current = { state: { ...EMPTY_STATE, exercises: [newer] }, sessions: [b] };
    const backup = readBackup(createBackup(state, [a]));
    const once = mergeBackup(current, backup);
    expect(once.state.exercises).toEqual([newer]);
    expect(once.sessions.map((s) => s.id)).toEqual(['a', 'b']);
    expect(mergeBackup(once, backup)).toEqual(once);
  });
});
