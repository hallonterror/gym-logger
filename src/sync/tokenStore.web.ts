// Web preview: localStorage instead of the device keychain.
import type { StoredTokens } from './tokenStore';

export type { StoredTokens };

const KEY = 'gym-logger.microsoft-tokens';

export async function loadTokens(): Promise<StoredTokens | null> {
  const text = globalThis.localStorage?.getItem(KEY);
  return text ? (JSON.parse(text) as StoredTokens) : null;
}

export async function saveTokens(tokens: StoredTokens): Promise<void> {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  globalThis.localStorage?.removeItem(KEY);
}
