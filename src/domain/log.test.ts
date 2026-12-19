import { session } from './fixtures';
import { entryOutcome, formatSets, repsDone, totalVolume, weeklyVolume } from './log';
import { kg } from './weight';

describe('log helpers', () => {
  it('shows reps actually done per set', () => {
    const s = session('1', 'A', '2026-12-01T10:00:00Z', ['done', 'failed', 'pending']);
    s.entries[0].sets[1].repsDone = 3;
    expect(formatSets(s.entries[0])).toBe('5 3 –');
    expect(repsDone({ state: 'failed', reps: 5 })).toBe(0);
  });

  it('classifies each exercise', () => {
    const at = '2026-12-01T10:00:00Z';
    expect(entryOutcome(session('1', 'A', at, ['done', 'done']).entries[0])).toBe('success');
    expect(entryOutcome(session('1', 'A', at, ['done', 'failed']).entries[0])).toBe('missed');
    expect(entryOutcome(session('1', 'A', at, ['pending']).entries[0])).toBe('skipped');
  });

  it('sums volume over finished sessions only', () => {
    const a = session('a', 'A', '2026-12-01T10:00:00Z', ['done']);
    const open = { ...session('b', 'A', '2026-12-02T10:00:00Z', ['done']), finishedAt: undefined };
    expect(totalVolume([a, open])).toBe(kg(300));
  });

  it('groups volume by week starting on Monday', () => {
    const sessions = [
      session('a', 'A', '2026-12-07T10:00:00', ['done']), // Monday
      session('b', 'B', '2026-12-13T10:00:00', ['done']), // Sunday, same week
      session('c', 'A', '2026-12-14T10:00:00', ['done', 'done']), // next Monday
    ];
    expect(weeklyVolume(sessions)).toEqual([
      { week: '2026-12-07', volume: kg(600) },
      { week: '2026-12-14', volume: kg(600) },
    ]);
  });
});
