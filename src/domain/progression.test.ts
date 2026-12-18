import { session, squat } from './fixtures';
import { applyProgression, entryVolume, nextSet, sessionVolume } from './progression';
import { kg } from './weight';

const at = '2026-12-01T10:00:00Z';

describe('nextSet', () => {
  it('goes done with full reps, then fails one rep at a time, then back to untouched', () => {
    let set = nextSet({ state: 'pending', reps: 3 });
    expect(set).toEqual({ state: 'done', reps: 3 });
    const seen = [];
    for (let i = 0; i < 4; i++) {
      set = nextSet(set);
      seen.push(set.state === 'failed' ? set.repsDone : set.state);
    }
    expect(seen).toEqual([2, 1, 0, 'pending']);
    expect(set).toEqual({ state: 'pending', reps: 3 });
  });

  it('handles single-rep sets', () => {
    expect(nextSet({ state: 'done', reps: 1 })).toEqual({ state: 'failed', reps: 1, repsDone: 0 });
    expect(nextSet({ state: 'failed', reps: 1, repsDone: 0 })).toEqual({
      state: 'pending',
      reps: 1,
    });
  });
});

describe('applyProgression', () => {
  it('adds the increment when every set succeeded', () => {
    const s = session('1', 'A', at, ['done', 'done', 'done']);
    expect(applyProgression([squat], s)[0].weight).toBe(kg(62.5));
  });

  it('keeps the weight when a set failed', () => {
    const s = session('1', 'A', at, ['done', 'failed', 'done']);
    expect(applyProgression([squat], s)[0].weight).toBe(kg(60));
  });

  it('does not progress when sets were left pending', () => {
    const s = session('1', 'A', at, ['done', 'pending']);
    expect(applyProgression([squat], s)[0].weight).toBe(kg(60));
  });

  it('carries a weight changed during the session forward', () => {
    const s = session('1', 'A', at, ['done', 'done'], kg(50));
    expect(applyProgression([squat], s)[0].weight).toBe(kg(52.5));
  });

  it('leaves exercises that were not touched alone', () => {
    const s = session('1', 'A', at, ['pending', 'pending'], kg(50));
    expect(applyProgression([squat], s)[0]).toBe(squat);
    const other = session('1', 'A', at, ['done'], kg(50), 'bench');
    expect(applyProgression([squat], other)[0]).toBe(squat);
  });
});

describe('volume', () => {
  it('counts the reps actually done, including those of failed sets', () => {
    const s = session('1', 'A', at, ['done', 'failed', 'pending']);
    s.entries[0].sets[1].repsDone = 3;
    expect(entryVolume(s.entries[0])).toBe(kg(60) * 5 + kg(60) * 3);
    expect(sessionVolume(s)).toBe(kg(480));
  });
});
