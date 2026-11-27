import { env } from './env';
import { createDbClient, setDbClient, type DbClient } from './db';
import { createHttpExecutor } from './db/http-executor';
import { createSupabaseExecutor } from './db/supabase-executor';
import { supabase } from './supabase';
import { createSupabaseAuth } from '@/features/auth/supabase-auth';
import { createLocalAuth, readLocalToken } from '@/features/auth/local-auth';
import type { AuthClient } from '@/features/auth/auth-client';

export interface Backend {
  kind: 'supabase' | 'local';
  auth: AuthClient;
  db: DbClient;
}

let backend: Backend | null = null;

/**
 * Single place where the backend driver is chosen. Everything else in the app
 * is backend-agnostic.
 */
export function initializeBackend(): Backend {
  if (backend) return backend;

  if (env.backend === 'supabase') {
    const client = supabase();
    const db = createDbClient(createSupabaseExecutor(client));
    setDbClient(db);
    backend = { kind: 'supabase', auth: createSupabaseAuth(client), db };
  } else {
    const auth = createLocalAuth();
    const db = createDbClient(createHttpExecutor(readLocalToken));
    setDbClient(db);
    backend = { kind: 'local', auth, db };
  }
  return backend;
}

export function getBackend(): Backend {
  if (!backend) return initializeBackend();
  return backend;
}
