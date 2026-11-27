/** Typed, validated access to build-time environment configuration. */

type Backend = 'supabase' | 'local';

interface AppEnv {
  backend: Backend;
  supabaseUrl: string;
  supabaseAnonKey: string;
  coverBucket: string;
  /** True when Supabase was requested but credentials are missing. */
  supabaseMisconfigured: boolean;
}

function readEnv(): AppEnv {
  const raw = import.meta.env;
  const requested = (raw.VITE_BACKEND as string | undefined)?.trim().toLowerCase();
  const supabaseUrl = (raw.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const supabaseAnonKey = (raw.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  const hasCreds = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

  // Explicit "supabase" without credentials is a configuration error we surface
  // in the UI. Otherwise fall back to the offline dev backend so the app is
  // always runnable.
  const backend: Backend = requested === 'supabase' || (requested === undefined && hasCreds)
    ? 'supabase'
    : 'local';

  return {
    backend,
    supabaseUrl,
    supabaseAnonKey,
    coverBucket: (raw.VITE_SUPABASE_COVER_BUCKET as string | undefined)?.trim() || 'course-covers',
    supabaseMisconfigured: backend === 'supabase' && !hasCreds,
  };
}

export const env = readEnv();
