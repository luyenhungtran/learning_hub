import { Query } from './query';
import type { DbExecutor, DbResult } from './types';
import type { InsertOf, RowOf, TableName, UpdateOf } from '@/types/database';

export interface DbClient {
  readonly kind: 'supabase' | 'local';
  from<K extends TableName>(table: K): Query<RowOf<K>, InsertOf<K>, UpdateOf<K>>;
  rpc<T>(fn: string, args?: Record<string, unknown>): Promise<DbResult<T>>;
}

export function createDbClient(executor: DbExecutor): DbClient {
  return {
    kind: executor.kind,
    from<K extends TableName>(table: K) {
      return new Query<RowOf<K>, InsertOf<K>, UpdateOf<K>>(executor, table);
    },
    rpc<T>(fn: string, args: Record<string, unknown> = {}) {
      return executor.rpc<T>(fn, args);
    },
  };
}
