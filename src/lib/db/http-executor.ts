import type { DbExecutor, DbResult, QueryDescriptor } from './types';

const BASE = '/__localdb';

/**
 * Talks to the offline development backend (a real PostgreSQL 16 instance
 * running as PGlite inside the Vite dev server). Dev-only: a production build
 * configured with VITE_BACKEND=supabase never uses this executor.
 */
export function createHttpExecutor(getToken: () => string | null): DbExecutor {
  async function post<T>(path: string, body: unknown): Promise<DbResult<T>> {
    try {
      const token = getToken();
      const response = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as DbResult<T> & { message?: string };
      if (!response.ok) {
        return {
          data: null,
          error: payload.error ?? {
            message: payload.message ?? `Local backend error (${response.status})`,
          },
        };
      }
      return payload;
    } catch (error) {
      return {
        data: null,
        error: {
          message:
            error instanceof Error
              ? `Không kết nối được backend cục bộ: ${error.message}`
              : 'Không kết nối được backend cục bộ.',
        },
      };
    }
  }

  return {
    kind: 'local',
    query<T>(descriptor: QueryDescriptor) {
      return post<T>('/query', descriptor);
    },
    rpc<T>(fn: string, args: Record<string, unknown>) {
      return post<T>('/rpc', { fn, args });
    },
  };
}
