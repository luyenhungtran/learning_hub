/**
 * Transport-agnostic database contracts.
 *
 * The whole application talks to the database through this small,
 * PostgREST-shaped interface. Two executors implement it:
 *   - `supabase-executor.ts`  -> supabase-js  (production)
 *   - `http-executor.ts`      -> local PGlite dev server (offline development)
 *
 * Because the descriptor mirrors PostgREST semantics, repository code is
 * written exactly once and runs unchanged on both backends.
 */

export type FilterOp =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'ilike'
  | 'in'
  | 'is'
  | 'contains';

export interface Filter {
  column: string;
  op: FilterOp;
  value: unknown;
}

export interface OrderSpec {
  column: string;
  ascending: boolean;
  nullsFirst?: boolean;
}

export type QueryOp = 'select' | 'insert' | 'update' | 'upsert' | 'delete';

export interface QueryDescriptor {
  table: string;
  op: QueryOp;
  /** Column list for SELECT / RETURNING. `*` means all columns. */
  columns: string;
  filters: Filter[];
  orders: OrderSpec[];
  limit?: number;
  offset?: number;
  /** Rows for insert / upsert. */
  values?: Record<string, unknown>[];
  /** Patch for update. */
  patch?: Record<string, unknown>;
  /** Comma separated conflict target for upsert. */
  onConflict?: string;
}

export interface DbError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

export interface DbResult<T> {
  data: T | null;
  error: DbError | null;
}

export interface DbExecutor {
  readonly kind: 'supabase' | 'local';
  query<T>(descriptor: QueryDescriptor): Promise<DbResult<T>>;
  rpc<T>(fn: string, args: Record<string, unknown>): Promise<DbResult<T>>;
}

/** Error thrown by repositories when a query fails. Carries a UI-safe message. */
export class DbQueryError extends Error {
  readonly code?: string;
  readonly details?: string;

  constructor(error: DbError, context?: string) {
    super(context ? `${context}: ${error.message}` : error.message);
    this.name = 'DbQueryError';
    this.code = error.code;
    this.details = error.details;
  }
}

/** Unwraps a DbResult, throwing a typed error instead of returning null data. */
export function unwrap<T>(result: DbResult<T>, context?: string): T {
  if (result.error) throw new DbQueryError(result.error, context);
  return result.data as T;
}
