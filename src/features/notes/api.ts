import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import { logActivity } from '@/features/progress/api';
import type { BookmarkRow, PersonalNoteRow } from '@/types/database';

export interface NoteTarget {
  subject_id?: string | null;
  chapter_id?: string | null;
  lesson_id?: string | null;
  question_id?: string | null;
}

export async function listNotes(target: NoteTarget): Promise<PersonalNoteRow[]> {
  let query = db().from('personal_notes').select();
  for (const [key, value] of Object.entries(target)) {
    if (value) query = query.eq(key, value);
  }
  return unwrap(await query.order('updated_at', { ascending: false }), 'Tải ghi chú');
}

export async function listAllNotes(): Promise<PersonalNoteRow[]> {
  return unwrap(
    await db().from('personal_notes').select().order('updated_at', { ascending: false }),
    'Tải ghi chú',
  );
}

export async function createNote(target: NoteTarget, content: string): Promise<PersonalNoteRow> {
  const note = unwrap(
    await db()
      .from('personal_notes')
      .insert({ ...target, content_markdown: content })
      .single(),
    'Tạo ghi chú',
  );
  await logActivity({ kind: 'note_created', subject_id: target.subject_id ?? null, lesson_id: target.lesson_id ?? null, title: 'Ghi chú mới' });
  return note;
}

export async function updateNote(id: string, content: string): Promise<PersonalNoteRow> {
  return unwrap(
    await db().from('personal_notes').update({ content_markdown: content }).eq('id', id).single(),
    'Lưu ghi chú',
  );
}

export async function deleteNote(id: string): Promise<void> {
  unwrap(await db().from('personal_notes').delete().eq('id', id), 'Xoá ghi chú');
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------
export async function listBookmarks(): Promise<BookmarkRow[]> {
  return unwrap(
    await db().from('bookmarks').select().order('created_at', { ascending: false }),
    'Tải bookmark',
  );
}

export async function listLessonBookmarks(lessonId: string): Promise<BookmarkRow[]> {
  return unwrap(
    await db().from('bookmarks').select().eq('lesson_id', lessonId).order('created_at'),
    'Tải bookmark của bài',
  );
}

export async function toggleBookmark(params: {
  lessonId: string;
  anchor?: string;
  label: string;
  subjectId?: string | null;
}): Promise<BookmarkRow | null> {
  const anchor = params.anchor ?? '';
  const existing = unwrap(
    await db()
      .from('bookmarks')
      .select()
      .eq('lesson_id', params.lessonId)
      .eq('anchor', anchor)
      .maybeSingle(),
    'Tải bookmark',
  );
  if (existing) {
    unwrap(await db().from('bookmarks').delete().eq('id', existing.id), 'Xoá bookmark');
    return null;
  }
  const created = unwrap(
    await db().from('bookmarks').insert({ lesson_id: params.lessonId, anchor, label: params.label }).single(),
    'Tạo bookmark',
  );
  await logActivity({
    kind: 'bookmark_created',
    subject_id: params.subjectId ?? null,
    lesson_id: params.lessonId,
    title: params.label,
    meta: { anchor },
  });
  return created;
}

export async function deleteBookmark(id: string): Promise<void> {
  unwrap(await db().from('bookmarks').delete().eq('id', id), 'Xoá bookmark');
}
