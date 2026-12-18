import { session, squat } from '@/domain/fixtures';
import { EMPTY_STATE, parseState, serializeState } from '@/domain/storage';
import { ConflictError, Remote, RemoteFile, SESSIONS_FILE, STATE_FILE, syncOnce } from './engine';

class FakeRemote implements Remote {
  files = new Map<string, RemoteFile>();
  version = 0;
  /** Called before each put; lets a test simulate another device writing first. */
  beforePut?: () => void;

  async get(name: string) {
    return this.files.get(name) ?? null;
  }

  write(name: string, text: string) {
    this.files.set(name, { text, eTag: `v${++this.version}` });
  }

  async put(name: string, text: string, ifMatch?: string) {
    this.beforePut?.();
    const current = this.files.get(name);
    if ((current && current.eTag !== ifMatch) || (!current && ifMatch)) {
      throw new ConflictError(name);
    }
    this.write(name, text);
  }
}

const bench = { ...squat, id: 'bench', name: 'Bench', updatedAt: '2026-12-02T00:00:00.000Z' };
const a = session('a', 'A', '2026-12-01T10:00:00Z', ['done']);
const b = session('b', 'B', '2026-12-03T10:00:00Z', ['done']);

describe('syncOnce', () => {
  it('uploads everything to an empty remote', async () => {
    const remote = new FakeRemote();
    const result = await syncOnce(remote, {
      state: { ...EMPTY_STATE, exercises: [squat] },
      sessions: [a],
    });
    expect(result.uploaded).toEqual([STATE_FILE, SESSIONS_FILE]);
    expect(parseState(remote.files.get(STATE_FILE)!.text).exercises).toEqual([squat]);
    expect(remote.files.get(SESSIONS_FILE)!.text).toBe(JSON.stringify(a) + '\n');
  });

  it('merges both ways and uploads only what changed', async () => {
    const remote = new FakeRemote();
    remote.write(STATE_FILE, serializeState({ ...EMPTY_STATE, exercises: [bench] }));
    remote.write(SESSIONS_FILE, JSON.stringify(a) + '\n');

    const result = await syncOnce(remote, {
      state: { ...EMPTY_STATE, exercises: [squat] },
      sessions: [a],
    });
    expect(result.state.exercises.map((e) => e.id).sort()).toEqual(['bench', 'squat']);
    expect(result.sessions).toEqual([a]);
    expect(result.uploaded).toEqual([STATE_FILE]);
  });

  it('does nothing when both sides already agree', async () => {
    const remote = new FakeRemote();
    const local = { state: { ...EMPTY_STATE, exercises: [squat] }, sessions: [a] };
    await syncOnce(remote, local);
    const again = await syncOnce(remote, local);
    expect(again.uploaded).toEqual([]);
  });

  it('re-merges when another device writes during the sync', async () => {
    const remote = new FakeRemote();
    remote.write(SESSIONS_FILE, JSON.stringify(a) + '\n');
    let raced = false;
    remote.beforePut = () => {
      if (!raced) {
        raced = true;
        remote.write(SESSIONS_FILE, [a, b].map((s) => JSON.stringify(s)).join('\n') + '\n');
      }
    };
    const c = session('c', 'A', '2026-12-05T10:00:00Z', ['done']);
    const result = await syncOnce(remote, { state: EMPTY_STATE, sessions: [c] });
    expect(result.sessions.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(remote.files.get(SESSIONS_FILE)!.text.trim().split('\n')).toHaveLength(3);
  });

  it('gives up after repeated conflicts', async () => {
    const remote = new FakeRemote();
    remote.beforePut = () => remote.write(STATE_FILE, serializeState(EMPTY_STATE));
    const local = { state: { ...EMPTY_STATE, exercises: [squat] }, sessions: [] };
    await expect(syncOnce(remote, local)).rejects.toThrow(ConflictError);
  });
});
