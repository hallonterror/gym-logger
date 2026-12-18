import { getAccessToken } from './auth';
import { GRAPH } from './config';
import { ConflictError, Remote, RemoteFile } from './engine';

/** OneDrive's app folder for this app: Apps/Gym Logger. */
const APP_ROOT = `${GRAPH}/me/drive/special/approot`;

async function graph(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  return fetch(path, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
  });
}

async function fail(res: Response, what: string): Promise<never> {
  let detail = '';
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    detail = body.error?.message ?? '';
  } catch {
    // Not JSON; the status is enough.
  }
  throw new Error(`OneDrive ${what} failed (${res.status})${detail ? `: ${detail}` : ''}`);
}

export const oneDrive: Remote = {
  async get(name): Promise<RemoteFile | null> {
    const res = await graph(`${APP_ROOT}:/${encodeURIComponent(name)}`);
    if (res.status === 404) return null;
    if (!res.ok) return fail(res, `reading ${name}`);
    const item = (await res.json()) as {
      eTag: string;
      '@microsoft.graph.downloadUrl': string;
    };
    // The download URL is pre-authenticated and short-lived.
    const content = await fetch(item['@microsoft.graph.downloadUrl']);
    if (!content.ok) return fail(content, `downloading ${name}`);
    return { text: await content.text(), eTag: item.eTag };
  },

  async put(name, text, ifMatch) {
    const res = await graph(`${APP_ROOT}:/${encodeURIComponent(name)}:/content`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'text/plain',
        ...(ifMatch ? { 'If-Match': ifMatch } : { 'If-None-Match': '*' }),
      },
      body: text,
    });
    if (res.status === 412 || res.status === 409) throw new ConflictError(name);
    if (!res.ok) return fail(res, `writing ${name}`);
  },
};
