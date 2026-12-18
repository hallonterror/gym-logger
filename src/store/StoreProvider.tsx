import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { AppState, EMPTY_STATE, mergeSessions, serializeSessions } from '@/domain/storage';
import { finishSession } from '@/domain/session';
import { Session } from '@/domain/types';
import { load, saveActive, saveSessions, saveState } from './files';
import { Action, reducer } from './reducer';

interface Store {
  state: AppState;
  sessions: Session[];
  dispatch: (action: Action) => void;
  /** Merge sessions from another device (via sync). */
  mergeRemoteSessions: (sessions: readonly Session[]) => void;
  /** The workout in progress on this device, if any. */
  active: Session | null;
  setActive: (session: Session | null) => void;
  /** Logs the active session and applies progression. Returns the logged session. */
  finishActive: () => Session | null;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, EMPTY_STATE);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [active, setActive] = useState<Session | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | string>('loading');
  const loaded = useRef(false);

  useEffect(() => {
    load()
      .then((data) => {
        dispatch({ type: 'loaded', state: data.state });
        setSessions(data.sessions);
        setActive(data.active);
        loaded.current = true;
        setStatus('ready');
      })
      .catch((e: Error) => setStatus(e.message));
  }, []);

  // Persist after every change once the stored data has been read.
  useEffect(() => {
    if (loaded.current) saveState(state);
  }, [state]);
  useEffect(() => {
    if (loaded.current) saveSessions(sessions);
  }, [sessions]);
  useEffect(() => {
    if (loaded.current) saveActive(active);
  }, [active]);

  function finishActive(): Session | null {
    if (!active) return null;
    const finished = finishSession(active);
    dispatch({ type: 'applyProgression', session: finished });
    setSessions((current) => mergeSessions(current, [finished]));
    setActive(null);
    return finished;
  }

  // Stable identity, so the sync loop doesn't restart on every render.
  const mergeRemoteSessions = useCallback((remote: readonly Session[]) => {
    setSessions((current) => {
      const merged = mergeSessions(current, remote);
      return serializeSessions(merged) === serializeSessions(current) ? current : merged;
    });
  }, []);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (status !== 'ready') {
    // Never overwrite files we couldn't read.
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>Could not read saved data: {status}</Text>
      </View>
    );
  }
  return (
    <StoreContext.Provider
      value={{ state, sessions, dispatch, mergeRemoteSessions, active, setActive, finishActive }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
