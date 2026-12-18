import * as AuthSession from 'expo-auth-session';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { GRAPH, MS_CLIENT_ID, MS_DISCOVERY, MS_SCOPES } from './config';
import { clearTokens, loadTokens, saveTokens, StoredTokens } from './tokenStore';

// Lets the sign-in popup (web) or browser tab hand its result back to the app.
WebBrowser.maybeCompleteAuthSession();

export class SignedOutError extends Error {
  constructor() {
    super('Not signed in to OneDrive');
  }
}

/**
 * Expo Go runs under its own exp:// address, which can't match the app's
 * registered redirect, so Microsoft sign-in only works in the web preview
 * and in real builds.
 */
export const signInSupported =
  Platform.OS === 'web' || Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

export function redirectUri(): string {
  if (Platform.OS === 'web') return globalThis.location.origin;
  return AuthSession.makeRedirectUri({ scheme: 'gymlogger', path: 'auth' });
}

function toStored(response: AuthSession.TokenResponse, account?: string): StoredTokens {
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken ?? '',
    expiresAt: (response.issuedAt + (response.expiresIn ?? 3600)) * 1000,
    account,
  };
}

async function fetchAccountName(accessToken: string): Promise<string | undefined> {
  const res = await fetch(`${GRAPH}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return undefined;
  const me = (await res.json()) as { userPrincipalName?: string; displayName?: string };
  return me.userPrincipalName ?? me.displayName;
}

/** Hook for the sign-in button. `signIn` resolves to the account name, or null if cancelled. */
export function useMicrosoftSignIn() {
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: MS_CLIENT_ID,
      scopes: MS_SCOPES,
      redirectUri: redirectUri(),
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
      extraParams: { prompt: 'select_account' },
    },
    MS_DISCOVERY,
  );

  async function signIn(): Promise<string | null> {
    if (!request) throw new Error('Sign-in is still loading, try again in a moment');
    const result = await promptAsync();
    if (result.type !== 'success') {
      if (result.type === 'error') throw new Error(result.error?.message ?? 'Sign-in failed');
      return null;
    }
    const tokens = await AuthSession.exchangeCodeAsync(
      {
        clientId: MS_CLIENT_ID,
        code: result.params.code,
        redirectUri: redirectUri(),
        extraParams: { code_verifier: request.codeVerifier ?? '' },
      },
      MS_DISCOVERY,
    );
    const account = await fetchAccountName(tokens.accessToken);
    await saveTokens(toStored(tokens, account));
    return account ?? 'Microsoft account';
  }

  return { ready: !!request, signIn };
}

/** A valid access token, refreshed when needed. Throws SignedOutError if there is none. */
export async function getAccessToken(): Promise<string> {
  const stored = await loadTokens();
  if (!stored) throw new SignedOutError();
  if (stored.expiresAt - 60_000 > Date.now()) return stored.accessToken;
  if (!stored.refreshToken) {
    await clearTokens();
    throw new SignedOutError();
  }
  try {
    const refreshed = await AuthSession.refreshAsync(
      { clientId: MS_CLIENT_ID, refreshToken: stored.refreshToken, scopes: MS_SCOPES },
      MS_DISCOVERY,
    );
    const next = toStored(refreshed, stored.account);
    // Microsoft may or may not rotate the refresh token.
    if (!next.refreshToken) next.refreshToken = stored.refreshToken;
    await saveTokens(next);
    return next.accessToken;
  } catch (e) {
    // invalid_grant: the refresh token expired or was revoked. Sign in again.
    if (String((e as Error).message).includes('invalid_grant')) {
      await clearTokens();
      throw new SignedOutError();
    }
    throw e;
  }
}

export async function signedInAccount(): Promise<string | null> {
  const stored = await loadTokens();
  return stored ? (stored.account ?? 'Microsoft account') : null;
}

export async function signOut(): Promise<void> {
  await clearTokens();
}
