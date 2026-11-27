import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import type { SearchResultRow } from '@/types/database';

/** Global search executed in PostgreSQL (titles + full lesson content). */
export async function searchContent(query: string, limit = 30): Promise<SearchResultRow[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return unwrap(
    await db().rpc<SearchResultRow[]>('search_content', { p_query: trimmed, p_limit: limit }),
    'Tìm kiếm',
  );
}
