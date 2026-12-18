import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState as RNAppState } from 'react-native';

import { useStore } from '@/store/StoreProvider';
import { signedInAccount, SignedOutError, signOut as clearSignIn } from './auth';
import { syncOnce } from './engine';
import { oneDrive } from './onedrive';

/** Wait this long after the last change before syncing, so typing doesn't sync per key. */
const DEBOUNCE_MS = 2000;

export interface SyncStatus {
  /** Signed-in account, or null when sync is off. */
  account: string | null;
  syncing: boolean;
  lastSyncAt?: Date;
  error?: string;
}

interface Sync extends SyncStatus {
  syncNow: () => void;
  signedIn: (account: string) => void;
  signOut: () => Promise<void>;
}

const SyncContext = createContext<Sync | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const { state, sessions, dispatch, mergeRemoteSessions } = useStore();
  const [status, setStatus] = useState<SyncStatus>({ account: null, syncing: false });

  // The sync reads the latest data through refs, so a running round never uses stale values.
  const latest = useRef({ state, sessions });
  latest.current = { state, sessions };
  const running = useRef(false);
  const again = useRef(false);
  const accountRef = useRef<string | null>(null);
  accountRef.current = status.account;

  const run = useCallback(async () => {
    if (!accountRef.current) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setStatus((s) => ({ ...s, syncing: true }));
    try {
      do {
        again.current = false;
        const result = await syncOnce(oneDrive, latest.current);
        dispatch({ type: 'mergeRemote', state: result.state });
        mergeRemoteSessions(result.sessions);
      } while (again.current);
      setStatus((s) => ({ ...s, syncing: false, lastSyncAt: new Date(), error: undefined }));
    } catch (e) {
      if (e instanceof SignedOutError) {
        setStatus({ account: null, syncing: false, error: 'Signed out. Sign in again to sync.' });
      } else {
        setStatus((s) => ({ ...s, syncing: false, error: (e as Error).message }));
      }
    } finally {
      running.current = false;
    }
  }, [dispatch, mergeRemoteSessions]);

  // Restore the sign-in from last time.
  useEffect(() => {
    signedInAccount().then((account) => setStatus((s) => ({ ...s, account })));
  }, []);

  // Sync shortly after any change, and right after signing in.
  useEffect(() => {
    if (!status.account) return;
    const timer = setTimeout(run, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [state, sessions, status.account, run]);

  // Pick up changes from other devices when the app comes back to the foreground.
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (next) => {
      if (next === 'active') run();
    });
    return () => sub.remove();
  }, [run]);

  const value: Sync = {
    ...status,
    syncNow: run,
    signedIn: (account) => setStatus({ account, syncing: false }),
    signOut: async () => {
      await clearSignIn();
      setStatus({ account: null, syncing: false });
    },
  };
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): Sync {
  const sync = useContext(SyncContext);
  if (!sync) throw new Error('useSync must be used inside <SyncProvider>');
  return sync;
}
