import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import type { ChapterRow, ChapterStatsRow, SubjectRow, SubjectStatsRow } from '@/types/database';
import type { TableName, UpdateOf } from '@/types/database';

/** Persists an explicit ordering (1-based) for a set of sibling rows. */
export async function persistOrder<K extends TableName>(table: K, ids: string[]): Promise<void> {
  await Promise.all(
    ids.map((id, index) =>
      db()
        .from(table)
        .update({ position: index + 1 } as UpdateOf<K>)
        .eq('id', id),
    ),
  );
}

/** Moves an item one slot up/down and persists the whole sibling order. */
export function movedIds(ids: string[], id: string, direction: -1 | 1): string[] {
  const index = ids.indexOf(id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

// ---------------------------------------------------------------------------
// Subjects (courses)
// ---------------------------------------------------------------------------
export async function listSubjects(): Promise<SubjectRow[]> {
  return unwrap(await db().from('subjects').select().order('position'), 'Tải danh sách khoá học');
}

export async function getSubject(id: string): Promise<SubjectRow | null> {
  return unwrap(await db().from('subjects').select().eq('id', id).maybeSingle(), 'Tải khoá học');
}

export async function listSubjectStats(): Promise<SubjectStatsRow[]> {
  return unwrap(await db().from('subject_stats').select(), 'Tải thống kê khoá học');
}

export async function createSubject(
  input: Pick<SubjectRow, 'title'> & Partial<SubjectRow>,
): Promise<SubjectRow> {
  return unwrap(await db().from('subjects').insert(input).single(), 'Tạo khoá học');
}

export async function updateSubject(id: string, patch: Partial<SubjectRow>): Promise<SubjectRow> {
  return unwrap(await db().from('subjects').update(patch).eq('id', id).single(), 'Cập nhật khoá học');
}

export async function deleteSubject(id: string): Promise<void> {
  unwrap(await db().from('subjects').delete().eq('id', id), 'Xoá khoá học');
}

export async function reorderSubjects(ids: string[]): Promise<void> {
  await persistOrder('subjects', ids);
}

// ---------------------------------------------------------------------------
// Chapters
// ---------------------------------------------------------------------------
export async function listChapters(subjectId: string): Promise<ChapterRow[]> {
  return unwrap(
    await db().from('chapters').select().eq('subject_id', subjectId).order('position'),
    'Tải danh sách chương',
  );
}

export async function listChapterStats(subjectId: string): Promise<ChapterStatsRow[]> {
  return unwrap(
    await db().from('chapter_stats').select().eq('subject_id', subjectId),
    'Tải thống kê chương',
  );
}

export async function createChapter(input: {
  subject_id: string;
  title: string;
  description?: string;
}): Promise<ChapterRow> {
  return unwrap(await db().from('chapters').insert(input).single(), 'Tạo chương');
}

export async function updateChapter(id: string, patch: Partial<ChapterRow>): Promise<ChapterRow> {
  return unwrap(await db().from('chapters').update(patch).eq('id', id).single(), 'Cập nhật chương');
}

export async function deleteChapter(id: string): Promise<void> {
  unwrap(await db().from('chapters').delete().eq('id', id), 'Xoá chương');
}

export async function reorderChapters(ids: string[]): Promise<void> {
  await persistOrder('chapters', ids);
}
