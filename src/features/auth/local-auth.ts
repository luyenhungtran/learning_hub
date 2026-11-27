import { AuthError, type AuthClient, type AuthUser } from './auth-client';

const TOKEN_KEY = 'learnhub.local.token';
const BASE = '/__localdb';

export function readLocalToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeLocalToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

/** Dev-only auth against the offline PGlite backend. */
export function createLocalAuth(): AuthClient {
  const listeners = new Set<(user: AuthUser | null) => void>();
  const emit = (user: AuthUser | null) => listeners.forEach((l) => l(user));

  return {
    kind: 'local',
    async getSession() {
      const token = readLocalToken();
      if (!token) return null;
      const response = await fetch(`${BASE}/auth/session`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return null;
      const payload = (await response.json()) as { data: { user: AuthUser } | null };
      if (!payload.data?.user) {
        writeLocalToken(null);
        return null;
      }
      return payload.data.user;
    },
    async signIn(email, password) {
      const response = await fetch(`${BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json()) as {
        data?: { access_token: string; user: AuthUser };
        error?: { message: string };
      };
      if (!response.ok || !payload.data) {
        throw new AuthError(payload.error?.message ?? 'Đăng nhập thất bại.');
      }
      writeLocalToken(payload.data.access_token);
      emit(payload.data.user);
      return payload.data.user;
    },
    async signOut() {
      writeLocalToken(null);
      emit(null);
    },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
