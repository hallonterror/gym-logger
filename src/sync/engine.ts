import {
  AppState,
  mergeSessions,
  parseSessions,
  parseState,
  serializeSessions,
  serializeState,
} from '@/domain/storage';
import { mergeState } from '@/domain/sync';
import { Session } from '@/domain/types';

export const STATE_FILE = 'state.json';
export const SESSIONS_FILE = 'sessions.jsonl';

export interface RemoteFile {
  text: string;
  /** Opaque version tag used to detect concurrent writes. */
  eTag: string;
}

/** Where the shared copy lives (OneDrive in the app, an in-memory fake in tests). */
export interface Remote {
  /** The file, or null if it doesn't exist yet. */
  get(name: string): Promise<RemoteFile | null>;
  /**
   * Writes the file. With `ifMatch`, only if the remote still has that eTag;
   * otherwise throws a ConflictError. Without it, only if the file doesn't exist.
   */
  put(name: string, text: string, ifMatch?: string): Promise<void>;
}

export class ConflictError extends Error {
  constructor(name: string) {
    super(`${name} changed on another device during sync`);
  }
}

export interface SyncResult {
  /** The merged state; the caller merges it into its (possibly newer) local state. */
  state: AppState;
  sessions: Session[];
  uploaded: string[];
}

async function syncFile<T>(
  remote: Remote,
  name: string,
  local: T,
  parse: (text: string) => T,
  merge: (local: T, remote: T) => T,
  serialize: (value: T) => string,
  uploaded: string[],
): Promise<T> {
  const file = await remote.get(name);
  const merged = file ? merge(local, parse(file.text)) : local;
  const text = serialize(merged);
  if (!file || text !== file.text) {
    await remote.put(name, text, file?.eTag);
    uploaded.push(name);
  }
  return merged;
}

/**
 * One sync round: for each file, download it, merge it with the local copy and
 * upload the result if the remote copy is missing or different. A concurrent
 * write from another device makes the upload fail with a ConflictError; the
 * round is then retried from the start (the merge is idempotent).
 */
export async function syncOnce(
  remote: Remote,
  local: { state: AppState; sessions: readonly Session[] },
  attempts = 3,
): Promise<SyncResult> {
  for (let attempt = 1; ; attempt++) {
    const uploaded: string[] = [];
    try {
      const state = await syncFile(
        remote,
        STATE_FILE,
        local.state,
        parseState,
        mergeState,
        serializeState,
        uploaded,
      );
      const sessions = await syncFile(
        remote,
        SESSIONS_FILE,
        [...local.sessions],
        (text) => parseSessions(text).sessions,
        mergeSessions,
        serializeSessions,
        uploaded,
      );
      return { state, sessions, uploaded };
    } catch (e) {
      if (!(e instanceof ConflictError) || attempt >= attempts) throw e;
    }
  }
}
