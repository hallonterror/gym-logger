import { squat } from './fixtures';
import { EMPTY_STATE, parseState } from './storage';
import { EPOCH, live, mergeById, mergeState } from './sync';
import { kg } from './weight';

const t = (h: number) => `2026-12-17T${String(h).padStart(2, '0')}:00:00.000Z`;

describe('mergeById', () => {
  it('keeps items that exist on only one side', () => {
    const bench = { ...squat, id: 'bench', name: 'Bench' };
    expect(
      mergeById([squat], [bench])
        .map((e) => e.id)
        .sort(),
    ).toEqual(['bench', 'squat']);
  });

  it('takes the most recently changed copy', () => {
    const phone = { ...squat, weight: kg(70), updatedAt: t(10) };
    const pc = { ...squat, weight: kg(65), updatedAt: t(9) };
    expect(mergeById([pc], [phone])[0].weight).toBe(kg(70));
    expect(mergeById([phone], [pc])[0].weight).toBe(kg(70));
  });

  it('lets a later deletion win over an earlier edit, and a later edit over a deletion', () => {
    const edited = { ...squat, updatedAt: t(10) };
    const deleted = { ...squat, updatedAt: t(9), deletedAt: t(11) };
    expect(live(mergeById([edited], [deleted]))).toEqual([]);
    const reEdited = { ...squat, updatedAt: t(12) };
    expect(live(mergeById([deleted], [reEdited]))).toEqual([reEdited]);
  });
});

describe('mergeState', () => {
  it('takes the newer settings and merges lists', () => {
    const local = {
      ...EMPTY_STATE,
      settings: { ...EMPTY_STATE.settings, unit: 'kg' as const, updatedAt: t(8) },
    };
    const remote = {
      ...EMPTY_STATE,
      settings: { ...EMPTY_STATE.settings, unit: 'lb' as const, updatedAt: t(9) },
      exercises: [squat],
    };
    const merged = mergeState(local, remote);
    expect(merged.settings.unit).toBe('lb');
    expect(merged.exercises).toEqual([squat]);
  });
});

describe('older files', () => {
  it('get epoch timestamps so any real change wins', () => {
    const { updatedAt: _ignored, ...old } = squat;
    const state = parseState(JSON.stringify({ exercises: [old] }));
    expect(state.exercises[0].updatedAt).toBe(EPOCH);
    expect(state.settings.updatedAt).toBe(EPOCH);
  });
});
