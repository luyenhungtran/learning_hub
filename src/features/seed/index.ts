import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import { createChapter, createSubject } from '@/features/courses/api';
import { createLesson, getLesson, updateLesson } from '@/features/lessons/api';
import { createQuestion, createQuiz, ensureInlineQuiz, type QuestionDraft } from '@/features/quizzes/api';
import { logActivity } from '@/features/progress/api';
import { SEED_SUBJECTS, type SeedQuestion, type SeedSubject } from './seed-data';
import {
  LEGACY_CONTENT_HASHES,
  LEGACY_DESCRIPTIONS,
  LEGACY_QUESTION_PROSE,
} from './content-manifest';

/**
 * Idempotent workspace seeding.
 *
 * Runs only through the normal repository layer (so RLS, triggers and ordering
 * behave exactly as they do for user-created content). A course whose title
 * already exists is never touched, so re-running is always safe.
 */

function toDraft(question: SeedQuestion): QuestionDraft {
  return {
    type: question.type,
    prompt_markdown: question.prompt,
    explanation_markdown: question.explanation,
    difficulty: question.difficulty,
    tags: question.tags,
    answer_key: question.type === 'short' ? { accepted: question.accepted ?? [], case_sensitive: false } : {},
    embed_key: question.key ?? null,
    options: (question.options ?? []).map((option) => ({
      label_markdown: option.label,
      is_correct: option.correct ?? false,
    })),
  };
}

async function seedSubject(seed: SeedSubject): Promise<{ chapters: number; lessons: number; questions: number }> {
  const subject = await createSubject({
    title: seed.title,
    description: seed.description,
    category: seed.category,
    difficulty: seed.difficulty,
    color: seed.color,
    icon: seed.icon,
  });

  let lessonCount = 0;
  let questionCount = 0;

  for (const chapter of seed.chapters) {
    const created = await createChapter({
      subject_id: subject.id,
      title: chapter.title,
      description: chapter.description,
    });

    for (const lesson of chapter.lessons) {
      const row = await createLesson({
        chapter_id: created.id,
        title: lesson.title,
        description: lesson.description,
        content_markdown: lesson.content ?? '',
        objectives: lesson.objectives ?? [],
        key_concepts: lesson.keyConcepts ?? [],
        summary_markdown: lesson.summary ?? '',
        estimated_minutes: lesson.minutes ?? 10,
        status: lesson.status ?? 'draft',
        published_at: lesson.status === 'published' ? new Date().toISOString() : null,
      });
      lessonCount += 1;

      if (lesson.questions?.length) {
        const inlineQuiz = await ensureInlineQuiz({
          subject_id: subject.id,
          chapter_id: created.id,
          lesson_id: row.id,
          lesson_title: row.title,
        });
        for (const question of lesson.questions) {
          await createQuestion(
            {
              quiz_id: inlineQuiz.id,
              subject_id: subject.id,
              chapter_id: created.id,
              lesson_id: row.id,
            },
            toDraft(question),
          );
          questionCount += 1;
        }
      }
    }
  }

  for (const quiz of seed.quizzes) {
    const chapterId = quiz.chapterTitle
      ? unwrap(
          await db().from('chapters').select().eq('subject_id', subject.id).eq('title', quiz.chapterTitle).maybeSingle(),
          'Tìm chương cho quiz',
        )?.id ?? null
      : null;

    const createdQuiz = await createQuiz({
      subject_id: subject.id,
      chapter_id: chapterId,
      scope: chapterId ? 'chapter' : 'course',
      kind: 'quiz',
      title: quiz.title,
      description: quiz.description,
      settings: { shuffle_questions: false, shuffle_options: false, pass_score: 70 },
    });

    for (const question of quiz.questions) {
      await createQuestion(
        { quiz_id: createdQuiz.id, subject_id: subject.id, chapter_id: chapterId },
        toDraft(question),
      );
      questionCount += 1;
    }
  }

  await logActivity({
    kind: 'course_created',
    subject_id: subject.id,
    title: subject.title,
    meta: { source: 'seed' },
  });

  return { chapters: seed.chapters.length, lessons: lessonCount, questions: questionCount };
}

export async function seedWorkspace(
  options: { force?: boolean } = {},
): Promise<{ seeded: boolean; message: string }> {
  const existing = unwrap(await db().from('subjects').select('id,title'), 'Kiểm tra dữ liệu hiện có');
  const existingTitles = new Set(existing.map((s) => s.title));
  const pending = SEED_SUBJECTS.filter((s) => !existingTitles.has(s.title));

  if (pending.length === 0) {
    return {
      seeded: false,
      message: existing.length
        ? 'Workspace đã có dữ liệu — bỏ qua seed.'
        : 'Không có khoá học mẫu nào để seed.',
    };
  }
  if (existing.length > 0 && !options.force) {
    // Still safe: only missing seed courses are added.
    console.info('[seed] adding missing seed courses to a non-empty workspace');
  }

  const totals = { chapters: 0, lessons: 0, questions: 0 };
  for (const seed of pending) {
    const result = await seedSubject(seed);
    totals.chapters += result.chapters;
    totals.lessons += result.lessons;
    totals.questions += result.questions;
  }

  return {
    seeded: true,
    message: `Đã tạo ${pending.length} khoá học · ${totals.chapters} chương · ${totals.lessons} bài học · ${totals.questions} câu hỏi.`,
  };
}

// ---------------------------------------------------------------------------
// Safe content sync
// ---------------------------------------------------------------------------

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Force-reseed a single course: deletes all of its data (including attempt
 * history and activity log rows) then recreates it from SEED_SUBJECTS.
 *
 * CASCADE handles chapters → lessons → quizzes → questions → options →
 * progress → bookmarks → notes. quiz_attempts and activity_log use
 * SET NULL so they must be removed explicitly.
 */
export async function reseedSubject(
  subjectTitle: string,
): Promise<{ reseeded: boolean; message: string }> {
  const seed = SEED_SUBJECTS.find((s) => s.title === subjectTitle);
  if (!seed) {
    return { reseeded: false, message: `Không tìm thấy khoá học mẫu "${subjectTitle}" trong seed.` };
  }

  const existing = unwrap(
    await db().from('subjects').select('id').eq('title', subjectTitle).maybeSingle(),
    'Tìm khoá học cần reseed',
  );
  if (!existing) {
    // Not yet seeded — normal seed will pick it up.
    await seedSubject(seed);
    return {
      reseeded: true,
      message: `Đã tạo mới khoá học "${subjectTitle}" từ seed.`,
    };
  }

  const subjectId = existing.id;

  // 1. Collect quiz IDs for this subject (needed to clean attempt_answers).
  const quizIds = unwrap(
    await db().from('quizzes').select('id').eq('subject_id', subjectId),
    'Lấy danh sách quiz',
  ).map((q) => q.id);

  // 2. Delete attempt_answers → quiz_attempts for these quizzes.
  if (quizIds.length > 0) {
    const attemptIds = unwrap(
      await db().from('quiz_attempts').select('id').in('quiz_id', quizIds),
      'Lấy danh sách lượt làm bài',
    ).map((a) => a.id);

    if (attemptIds.length > 0) {
      await db().from('attempt_answers').delete().in('attempt_id', attemptIds);
      await db().from('quiz_attempts').delete().in('id', attemptIds);
    }
  }

  // 3. Delete remaining quiz_attempts tied to this subject (course-scope).
  await db().from('quiz_attempts').delete().eq('subject_id', subjectId);

  // 4. Delete activity_log rows for this subject.
  await db().from('activity_log').delete().eq('subject_id', subjectId);

  // 5. Delete the subject itself — CASCADE removes chapters, lessons,
  //    quizzes, questions, options, progress, bookmarks, notes.
  unwrap(await db().from('subjects').delete().eq('id', subjectId), 'Xoá khoá học cũ');

  // 6. Re-seed from scratch.
  await seedSubject(seed);

  return {
    reseeded: true,
    message: `Đã reseed khoá học "${subjectTitle}" — toàn bộ dữ liệu cũ được thay bằng cấu trúc seed mới.`,
  };
}

export interface ContentSyncResult {
  /** Lessons whose markdown was replaced with the current seed revision. */
  updated: number;
  /** Lessons skipped because the learner edited them (hash mismatch). */
  skipped: number;
  /** Seed lessons that do not exist in this workspace yet. */
  missing: number;
  /** Human-readable per-lesson outcome. */
  details: string[];
}

/**
 * Upgrade published seed lessons to the current seed markdown, but only when
 * the stored markdown is byte-identical to a known previous revision.
 *
 * This is deliberately conservative: progress, bookmarks, notes, quiz answers,
 * IDs and relationships are never touched, and any lesson with learner edits
 * is reported as skipped instead of being overwritten.
 */
export async function syncSeedContent(): Promise<ContentSyncResult> {
  const index = unwrap(
    await db().from('lesson_index').select(),
    'Đọc mục lục để đồng bộ nội dung',
  );
  const byKey = new Map(
    index.map((row) => [`${row.subject_title}::${row.chapter_title}::${row.title}`, row]),
  );

  const result: ContentSyncResult = { updated: 0, skipped: 0, missing: 0, details: [] };

  for (const subject of SEED_SUBJECTS) {
    for (const chapter of subject.chapters) {
      for (const lesson of chapter.lessons) {
        if (!lesson.content || lesson.status !== 'published') continue;

        const key = `${subject.title}::${chapter.title}::${lesson.title}`;
        const indexRow = byKey.get(key);
        if (!indexRow) {
          result.missing += 1;
          result.details.push(`Chưa có trong workspace: ${lesson.title}`);
          continue;
        }

        const current = await getLesson(indexRow.lesson_id);
        if (!current) {
          result.missing += 1;
          result.details.push(`Không đọc được bài học: ${lesson.title}`);
          continue;
        }

        const currentHash = await sha256Hex(current.content_markdown);
        const legacyHashes = LEGACY_CONTENT_HASHES[lesson.title] ?? [];
        if (!legacyHashes.includes(currentHash)) {
          result.skipped += 1;
          result.details.push(`Giữ nguyên (đã có chỉnh sửa): ${lesson.title}`);
          continue;
        }

        const patch: Parameters<typeof updateLesson>[1] = {
          content_markdown: lesson.content,
        };

        // Only refresh the description when it is still the known old wording.
        const oldDescriptions = LEGACY_DESCRIPTIONS[lesson.title] ?? [];
        if (oldDescriptions.includes(current.description)) {
          patch.description = lesson.description;
        }

        await updateLesson(current.id, patch);
        result.updated += 1;
        result.details.push(`Đã cập nhật: ${lesson.title}`);
      }
    }
  }

  // Upgrade inline quiz prose in place. Only the two markdown text fields of
  // questions still carrying the exact legacy wording are rewritten; options,
  // answer keys, ids, ordering and learner attempts are left untouched.
  const questions = unwrap(await db().from('questions').select(), 'Đọc ngân hàng câu hỏi');
  for (const question of questions) {
    const patch: { prompt_markdown?: string; explanation_markdown?: string } = {};
    const oldPrompt = LEGACY_QUESTION_PROSE[question.prompt_markdown];
    if (oldPrompt) patch.prompt_markdown = oldPrompt;
    const oldExplanation = LEGACY_QUESTION_PROSE[question.explanation_markdown ?? ''];
    if (oldExplanation) patch.explanation_markdown = oldExplanation;
    if (Object.keys(patch).length === 0) continue;
    await db().from('questions').update(patch).eq('id', question.id);
    result.updated += 1;
    result.details.push(`Đã cập nhật câu hỏi: ${question.embed_key ?? question.id}`);
  }

  return result;
}
