import { AppState, serializeState, Settings } from '@/domain/storage';
import { mergeState } from '@/domain/sync';
import { Exercise, Id } from '@/domain/types';

type Change =
  | { type: 'saveExercise'; exercise: Exercise }
  | { type: 'deleteExercise'; id: Id }
  | { type: 'updateSettings'; settings: Partial<Omit<Settings, 'updatedAt'>> };

/** `at` is the change time (ISO); it defaults to now and is set explicitly in tests. */
export type Action =
  | { type: 'loaded'; state: AppState }
  /** Merge in a copy from another device (via sync). */
  | { type: 'mergeRemote'; state: AppState }
  | (Change & { at?: string });

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'loaded') return action.state;
  if (action.type === 'mergeRemote') {
    const merged = mergeState(state, action.state);
    // Keep the same object when nothing changed, so no save/sync is triggered.
    return serializeState(merged) === serializeState(state) ? state : merged;
  }
  const at = action.at ?? new Date().toISOString();
  switch (action.type) {
    case 'saveExercise': {
      const exercise = { ...action.exercise, updatedAt: at };
      const exists = state.exercises.some((e) => e.id === exercise.id);
      const exercises = exists
        ? state.exercises.map((e) => (e.id === exercise.id ? exercise : e))
        : [...state.exercises, exercise];
      return { ...state, exercises };
    }
    case 'deleteExercise':
      // Keep a tombstone so the deletion syncs; drop it from workouts that use it.
      return {
        ...state,
        exercises: state.exercises.map((e) =>
          e.id === action.id ? { ...e, deletedAt: at, updatedAt: at } : e,
        ),
        workouts: state.workouts.map((w) =>
          w.exercises.some((x) => x.exerciseId === action.id)
            ? {
                ...w,
                updatedAt: at,
                exercises: w.exercises.filter((x) => x.exerciseId !== action.id),
              }
            : w,
        ),
      };
    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.settings, updatedAt: at } };
  }
}
