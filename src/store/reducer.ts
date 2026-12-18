import { AppState, serializeState, Settings } from '@/domain/storage';
import { live, mergeState } from '@/domain/sync';
import { applyProgression } from '@/domain/progression';
import { Exercise, Id, Session, Workout } from '@/domain/types';

type Change =
  | { type: 'saveExercise'; exercise: Exercise }
  | { type: 'deleteExercise'; id: Id }
  | { type: 'saveWorkout'; workout: Workout }
  | { type: 'deleteWorkout'; id: Id }
  /** Move a workout one step earlier (-1) or later (+1) in the rotation. */
  | { type: 'moveWorkout'; id: Id; by: -1 | 1 }
  /** A finished session: raise the weight of exercises where every set succeeded. */
  | { type: 'applyProgression'; session: Session }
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
    case 'saveWorkout': {
      const workout = { ...action.workout, updatedAt: at };
      const exists = state.workouts.some((w) => w.id === workout.id);
      const workouts = exists
        ? state.workouts.map((w) => (w.id === workout.id ? workout : w))
        : [...state.workouts, workout];
      return { ...state, workouts };
    }
    case 'deleteWorkout':
      return {
        ...state,
        workouts: state.workouts.map((w) =>
          w.id === action.id ? { ...w, deletedAt: at, updatedAt: at } : w,
        ),
      };
    case 'moveWorkout': {
      const ordered = rotation(state);
      const i = ordered.findIndex((w) => w.id === action.id);
      const j = i + action.by;
      if (i < 0 || j < 0 || j >= ordered.length) return state;
      [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      // Renumber the whole rotation so positions stay 0..n-1 after merges.
      const positions = new Map(ordered.map((w, index) => [w.id, index]));
      return {
        ...state,
        workouts: state.workouts.map((w) => {
          const position = positions.get(w.id);
          return position === undefined || position === w.position
            ? w
            : { ...w, position, updatedAt: at };
        }),
      };
    }
    case 'applyProgression': {
      const progressed = applyProgression(state.exercises, action.session);
      return {
        ...state,
        // Only exercises whose weight changed get a new timestamp (and sync).
        exercises: state.exercises.map((e, i) =>
          progressed[i].weight === e.weight ? e : { ...progressed[i], updatedAt: at },
        ),
      };
    }
    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.settings, updatedAt: at } };
  }
}

/** Live workouts in rotation order. */
export function rotation(state: AppState): Workout[] {
  return live(state.workouts).sort(
    (a, b) => a.position - b.position || a.name.localeCompare(b.name),
  );
}
