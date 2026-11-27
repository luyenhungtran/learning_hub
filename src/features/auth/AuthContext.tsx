import * as React from 'react';
import { getBackend } from '@/lib/backend';
import { AuthError, type AuthUser } from './auth-client';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const auth = React.useMemo(() => getBackend().auth, []);
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    auth
      .getSession()
      .then((session) => {
        if (alive) setUser(session);
      })
      .catch(() => {
        if (alive) setUser(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    const unsubscribe = auth.onChange((next) => {
      if (alive) setUser(next);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [auth]);

  const signIn = React.useCallback(
    async (email: string, password: string) => {
      const next = await auth.signIn(email, password);
      setUser(next);
    },
    [auth],
  );

  const signOut = React.useCallback(async () => {
    await auth.signOut();
    setUser(null);
  }, [auth]);

  const value = React.useMemo<AuthContextValue>(
    () => ({ user, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được dùng bên trong <AuthProvider>.');
  return ctx;
}

export { AuthError };
