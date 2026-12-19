import { Grams } from './weight';

export type Id = string;

/** Fields that let two copies of the data be merged item by item. */
export interface Syncable {
  id: Id;
  /** ISO timestamp of the last change. */
  updatedAt: string;
  /** Set instead of removing the item, so the deletion reaches other devices. */
  deletedAt?: string;
}

export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'bodyweight';

export interface Exercise extends Syncable {
  name: string;
  /** Current working weight, shared by every workout that uses the exercise. */
  weight: Grams;
  /** Added to `weight` after a session where every set succeeded. */
  increment: Grams;
  equipment: Equipment;
  /** Bar weight for barbell exercises. */
  barWeight: Grams;
  /** Free text, e.g. "pin 7, seat 3" or "blue band". */
  note: string;
  defaultSets: number;
  defaultReps: number;
  restSeconds: number;
}

export interface WorkoutExercise {
  exerciseId: Id;
  sets: number;
  reps: number;
  /** Overrides the exercise's rest time when set. */
  restSeconds?: number;
}

export interface Workout extends Syncable {
  name: string;
  /** Position in the rotation (A = 0, B = 1, …). */
  position: number;
  exercises: WorkoutExercise[];
}

export type SetState = 'pending' | 'done' | 'failed';

export interface SetResult {
  state: SetState;
  /** Planned reps. */
  reps: number;
  /** Reps actually done, if different from planned. */
  repsDone?: number;
}

export interface SessionEntry {
  exerciseId: Id;
  /** Weight used in this session. */
  weight: Grams;
  sets: SetResult[];
}

export interface Session {
  id: Id;
  workoutId: Id;
  /** ISO timestamps. */
  startedAt: string;
  finishedAt?: string;
  entries: SessionEntry[];
  /** Rest countdown in progress. Only on the workout in progress; never logged. */
  rest?: Rest;
  /** Set when a logged workout is deleted; the marker syncs so other devices drop it too. */
  deletedAt?: string;
}

export interface Rest {
  /** ISO time the rest is over. */
  endsAt: string;
  /** Length of this rest, for the progress bar. */
  seconds: number;
}
