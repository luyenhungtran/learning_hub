import type { SupabaseClient } from '@supabase/supabase-js';
import { AuthError, type AuthClient } from './auth-client';

export function createSupabaseAuth(client: SupabaseClient): AuthClient {
  return {
    kind: 'supabase',
    async getSession() {
      const { data, error } = await client.auth.getSession();
      if (error) throw new AuthError(error.message);
      const user = data.session?.user;
      return user ? { id: user.id, email: user.email ?? '' } : null;
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) {
        throw new AuthError(
          error.message === 'Invalid login credentials'
            ? 'Email hoặc mật khẩu không đúng.'
            : error.message,
        );
      }
      return { id: data.user.id, email: data.user.email ?? email };
    },
    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw new AuthError(error.message);
    },
    onChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        const user = session?.user;
        listener(user ? { id: user.id, email: user.email ?? '' } : null);
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
