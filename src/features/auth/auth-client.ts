export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthClient {
  readonly kind: 'supabase' | 'local';
  getSession(): Promise<AuthUser | null>;
  signIn(email: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;
  onChange(listener: (user: AuthUser | null) => void): () => void;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
