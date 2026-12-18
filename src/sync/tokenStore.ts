import * as SecureStore from 'expo-secure-store';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds. */
  expiresAt: number;
  /** Shown in Settings, e.g. "daniel@hotmail.com". */
  account?: string;
}

const KEY = 'gym-logger.microsoft-tokens';

export async function loadTokens(): Promise<StoredTokens | null> {
  const text = await SecureStore.getItemAsync(KEY);
  return text ? (JSON.parse(text) as StoredTokens) : null;
}

export async function saveTokens(tokens: StoredTokens): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
