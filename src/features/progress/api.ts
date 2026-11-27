import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import type { ActivityKind, ActivityLogRow, LessonProgressRow, ProgressStatus } from '@/types/database';

export async function logActivity(input: {
  kind: ActivityKind;
  subject_id?: string | null;
  lesson_id?: string | null;
  attempt_id?: string | null;
  title?: string;
  meta?: Record<string, unknown>;
}): Promise<void> {
  unwrap(
    await db().from('activity_log').insert({
      kind: input.kind,
      subject_id: input.subject_id ?? null,
      lesson_id: input.lesson_id ?? null,
      attempt_id: input.attempt_id ?? null,
      title: input.title ?? '',
      meta: input.meta ?? {},
    }),
    'Ghi nhật ký học tập',
  );
}

export async function listActivity(limit = 30): Promise<ActivityLogRow[]> {
  return unwrap(
    await db().from('activity_log').select().order('occurred_at', { ascending: false }).limit(limit),
    'Tải hoạt động gần đây',
  );
}

export async function listProgress(): Promise<LessonProgressRow[]> {
  return unwrap(await db().from('lesson_progress').select(), 'Tải tiến độ học tập');
}

export async function getLessonProgress(lessonId: string): Promise<LessonProgressRow | null> {
  return unwrap(
    await db().from('lesson_progress').select().eq('lesson_id', lessonId).maybeSingle(),
    'Tải tiến độ bài học',
  );
}

const REOPEN_LOG_WINDOW_MS = 15 * 60 * 1000;

/**
 * Marks a lesson as opened: creates/updates progress, remembers it as the
 * resume point, and records an activity event (throttled to avoid noise).
 */
export async function touchLesson(params: {
  lessonId: string;
  subjectId: string;
  title: string;
}): Promise<LessonProgressRow> {
  const existing = await getLessonProgress(params.lessonId);
  const now = new Date().toISOString();
  const status: ProgressStatus = existing?.status === 'completed' ? 'completed' : 'in_progress';

  const row = unwrap(
    await db()
      .from('lesson_progress')
      .upsert(
        {
          lesson_id: params.lessonId,
          status,
          last_accessed_at: now,
          ...(existing ? {} : { first_accessed_at: now }),
        },
        { onConflict: 'user_id,lesson_id' },
      )
      .single(),
    'Cập nhật tiến độ bài học',
  );

  unwrap(
    await db()
      .from('user_preferences')
      .upsert(
        { last_lesson_id: params.lessonId, last_subject_id: params.subjectId },
        { onConflict: 'user_id' },
      ),
    'Lưu bài học đang học',
  );

  const lastLogged = existing ? new Date(existing.last_accessed_at).getTime() : 0;
  if (Date.now() - lastLogged > REOPEN_LOG_WINDOW_MS) {
    await logActivity({
      kind: 'lesson_opened',
      subject_id: params.subjectId,
      lesson_id: params.lessonId,
      title: params.title,
    });
  }
  return row;
}

export async function setLessonStatus(params: {
  lessonId: string;
  subjectId: string;
  title: string;
  status: ProgressStatus;
}): Promise<LessonProgressRow> {
  const existing = await getLessonProgress(params.lessonId);
  const row = unwrap(
    await db()
      .from('lesson_progress')
      .upsert(
        {
          lesson_id: params.lessonId,
          status: params.status,
          last_accessed_at: new Date().toISOString(),
          ...(existing ? {} : { first_accessed_at: new Date().toISOString() }),
        },
        { onConflict: 'user_id,lesson_id' },
      )
      .single(),
    'Cập nhật trạng thái bài học',
  );

  if (params.status === 'completed' && existing?.status !== 'completed') {
    await logActivity({
      kind: 'lesson_completed',
      subject_id: params.subjectId,
      lesson_id: params.lessonId,
      title: params.title,
    });
  } else if (params.status !== 'completed' && existing?.status === 'completed') {
    await logActivity({
      kind: 'lesson_reopened',
      subject_id: params.subjectId,
      lesson_id: params.lessonId,
      title: params.title,
    });
  }
  return row;
}

export async function addReadTime(lessonId: string, seconds: number): Promise<void> {
  if (seconds < 5) return;
  const existing = await getLessonProgress(lessonId);
  if (!existing) return;
  unwrap(
    await db()
      .from('lesson_progress')
      .update({ read_seconds: existing.read_seconds + Math.round(seconds) })
      .eq('id', existing.id),
    'Cập nhật thời gian đọc',
  );
}
