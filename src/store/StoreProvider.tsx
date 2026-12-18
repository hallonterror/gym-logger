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
import { Session } from '@/domain/types';
import { load, saveSessions, saveState } from './files';
import { Action, reducer } from './reducer';

interface Store {
  state: AppState;
  sessions: Session[];
  dispatch: (action: Action) => void;
  /** Merge sessions from another device (via sync). */
  mergeRemoteSessions: (sessions: readonly Session[]) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, EMPTY_STATE);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | string>('loading');
  const loaded = useRef(false);

  useEffect(() => {
    load()
      .then((data) => {
        dispatch({ type: 'loaded', state: data.state });
        setSessions(data.sessions);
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
    <StoreContext.Provider value={{ state, sessions, dispatch, mergeRemoteSessions }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
