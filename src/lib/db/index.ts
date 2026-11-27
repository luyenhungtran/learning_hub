import type { DbClient } from './client';

let active: DbClient | null = null;

/** Injected at bootstrap (browser) or by tests / seed scripts (Node). */
export function setDbClient(client: DbClient): void {
  active = client;
}

export function db(): DbClient {
  if (!active) {
    throw new Error(
      'Database client chưa được khởi tạo. Gọi setDbClient() trong lúc bootstrap ứng dụng.',
    );
  }
  return active;
}

export function hasDbClient(): boolean {
  return active !== null;
}

export type { DbClient } from './client';
export { createDbClient } from './client';
export { DbQueryError, unwrap } from './types';
export type { DbResult, DbError } from './types';
