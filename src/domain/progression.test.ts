import { session, squat } from './fixtures';
import { applyProgression, entryVolume, nextSetState, sessionVolume } from './progression';
import { kg } from './weight';

const at = '2026-12-01T10:00:00Z';

describe('nextSetState', () => {
  it('cycles pending → done → failed → pending', () => {
    expect(nextSetState('pending')).toBe('done');
    expect(nextSetState('done')).toBe('failed');
    expect(nextSetState('failed')).toBe('pending');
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
  it('counts only completed sets, using reps done when recorded', () => {
    const s = session('1', 'A', at, ['done', 'failed', 'done']);
    s.entries[0].sets[2].repsDone = 3;
    expect(entryVolume(s.entries[0])).toBe(kg(60) * 5 + kg(60) * 3);
    expect(sessionVolume(s)).toBe(kg(480));
  });
});
