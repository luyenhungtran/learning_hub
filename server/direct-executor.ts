import type { DbExecutor, DbResult, QueryDescriptor } from '../src/lib/db/types';
import type { SqlEngine } from './sql-engine';

/** In-process executor used by the seed routine and by integration tests. */
export function createDirectExecutor(engine: SqlEngine, userId: string): DbExecutor {
  return {
    kind: 'local',
    query<T>(descriptor: QueryDescriptor): Promise<DbResult<T>> {
      return engine.query<T>(descriptor, userId);
    },
    rpc<T>(fn: string, args: Record<string, unknown>): Promise<DbResult<T>> {
      return engine.rpc<T>(fn, args, userId);
    },
  };
}
