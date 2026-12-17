import { AppState } from './storage';
import { Syncable } from './types';

export const EPOCH = '1970-01-01T00:00:00.000Z';

/** When an item last changed, counting a deletion as a change. */
export function changedAt(item: Syncable): string {
  return item.deletedAt && item.deletedAt > item.updatedAt ? item.deletedAt : item.updatedAt;
}

/** Items that haven't been deleted. */
export function live<T extends Syncable>(items: readonly T[]): T[] {
  return items.filter((i) => !i.deletedAt);
}

/** Union by id; where both sides have an item, the most recently changed one wins. */
export function mergeById<T extends Syncable>(a: readonly T[], b: readonly T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of [...a, ...b]) {
    const existing = byId.get(item.id);
    if (!existing || changedAt(item) > changedAt(existing)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

/** Merges two copies of state.json. Settings: the newer copy wins as a whole. */
export function mergeState(local: AppState, remote: AppState): AppState {
  const settings =
    remote.settings.updatedAt > local.settings.updatedAt ? remote.settings : local.settings;
  return {
    settings,
    exercises: mergeById(local.exercises, remote.exercises),
    workouts: mergeById(local.workouts, remote.workouts),
  };
}
