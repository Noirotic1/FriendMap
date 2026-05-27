import { writable, get } from 'svelte/store';

type TokenResponse = { access_token: string; expires_in: number; error?: string };

const SCOPES = 'https://www.googleapis.com/auth/drive.appdata';
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

export const authState = writable<{ token?: string; email?: string; expiresAt?: number }>({});

let tokenClient: { requestAccessToken: (opts?: { prompt?: string }) => void } | undefined;

function ensureClient(): Promise<void> {
  return new Promise((resolve, reject) => {
    const tryInit = () => {
      const g = (window as unknown as { google?: { accounts?: { oauth2?: { initTokenClient?: (cfg: object) => typeof tokenClient } } } }).google;
      if (g?.accounts?.oauth2?.initTokenClient) {
        tokenClient = g.accounts.oauth2.initTokenClient!({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: (resp: TokenResponse) => {
            if (resp.error || !resp.access_token) return;
            authState.set({ token: resp.access_token, expiresAt: Date.now() + resp.expires_in * 1000 });
          },
        });
        resolve();
      } else if (Date.now() - start > 5000) {
        reject(new Error('GIS script failed to load'));
      } else {
        setTimeout(tryInit, 100);
      }
    };
    const start = Date.now();
    tryInit();
  });
}

export async function signIn(): Promise<void> {
  await ensureClient();
  tokenClient?.requestAccessToken({ prompt: 'consent' });
}

export function signOut(): void {
  const a = get(authState);
  if (a.token) {
    const g = (window as unknown as { google?: { accounts?: { oauth2?: { revoke?: (t: string) => void } } } }).google;
    g?.accounts?.oauth2?.revoke?.(a.token);
  }
  authState.set({});
}

export function token(): string | undefined {
  const a = get(authState);
  if (!a.token || (a.expiresAt && a.expiresAt < Date.now())) return undefined;
  return a.token;
}
