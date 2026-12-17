import { AppState, Settings } from '@/domain/storage';
import { Exercise, Id } from '@/domain/types';

export type Action =
  | { type: 'loaded'; state: AppState }
  | { type: 'saveExercise'; exercise: Exercise }
  | { type: 'deleteExercise'; id: Id }
  | { type: 'updateSettings'; settings: Partial<Settings> };

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'loaded':
      return action.state;
    case 'saveExercise': {
      const exists = state.exercises.some((e) => e.id === action.exercise.id);
      const exercises = exists
        ? state.exercises.map((e) => (e.id === action.exercise.id ? action.exercise : e))
        : [...state.exercises, action.exercise];
      return { ...state, exercises };
    }
    case 'deleteExercise':
      return {
        ...state,
        exercises: state.exercises.filter((e) => e.id !== action.id),
        workouts: state.workouts.map((w) => ({
          ...w,
          exercises: w.exercises.filter((x) => x.exerciseId !== action.id),
        })),
      };
    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.settings } };
  }
}
