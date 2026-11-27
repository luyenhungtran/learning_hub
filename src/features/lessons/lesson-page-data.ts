import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';

/** Resolves the owning subject of a chapter (used by the lesson page). */
export async function getChapterSubjectId(chapterId: string): Promise<string | null> {
  const row = unwrap(
    await db().from('chapters').select('subject_id').eq('id', chapterId).maybeSingle(),
    'Tải thông tin chương',
  );
  return row?.subject_id ?? null;
}
