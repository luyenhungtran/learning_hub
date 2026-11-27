import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SqlEngine } from '../server/sql-engine';
import { createDirectExecutor } from '../server/direct-executor';
import { createDbClient, setDbClient } from '../src/lib/db';
import { seedWorkspace } from '../src/features/seed';
import * as courses from '../src/features/courses/api';
import * as lessons from '../src/features/lessons/api';
import * as quizzes from '../src/features/quizzes/api';
import * as attempts from '../src/features/quizzes/attempts';
import * as progress from '../src/features/progress/api';
import * as notes from '../src/features/notes/api';
import { searchContent } from '../src/features/search/api';
import { activityByDay } from '../src/features/analytics/api';
import { gradeAnswer, questionToGradable } from '../src/features/quizzes/grading';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const USER_A = '00000000-0000-4000-8000-000000000001';
const USER_B = '00000000-0000-4000-8000-000000000002';
const dataDir = path.resolve(rootDir, '.cache/test-db', randomUUID());

let engine: SqlEngine;

function asUser(userId: string) {
  setDbClient(createDbClient(createDirectExecutor(engine, userId)));
}

beforeAll(async () => {
  engine = await SqlEngine.create({
    dataDir,
    migrationsDir: path.resolve(rootDir, 'supabase/migrations'),
    shimPath: path.resolve(rootDir, 'server/pg-shim.sql'),
    demoUserId: USER_A,
    demoUserEmail: 'learner@local.dev',
  });
  await engine.pg.query('insert into auth.users (id, email) values ($1, $2) on conflict do nothing', [
    USER_B,
    'intruder@local.dev',
  ]);
  asUser(USER_A);
});

afterAll(async () => {
  await engine?.close();
  await rm(dataDir, { recursive: true, force: true });
});

describe('migrations + RLS', () => {
  it('applies every migration file', async () => {
    const result = await engine.pg.query<{ name: string }>(
      'select name from learnhub_local.applied_migrations order by name',
    );
    expect(result.rows.map((r) => r.name)).toEqual([
      '0001_schema.sql',
      '0002_rls.sql',
      '0003_views_functions.sql',
      '0004_storage.sql',
    ]);
  });

  it('creates all core tables with RLS enabled', async () => {
    const result = await engine.pg.query<{ tablename: string; rowsecurity: boolean }>(
      `select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename`,
    );
    const names = result.rows.map((r) => r.tablename);
    for (const table of [
      'subjects', 'chapters', 'lessons', 'quizzes', 'questions', 'question_options',
      'quiz_attempts', 'attempt_answers', 'lesson_progress', 'bookmarks',
      'personal_notes', 'activity_log', 'user_preferences',
    ]) {
      expect(names).toContain(table);
    }
    expect(result.rows.every((r) => r.rowsecurity)).toBe(true);
  });

  it('hides another user\'s rows (RLS SELECT)', async () => {
    await courses.createSubject({ title: 'Khoá của A' });
    asUser(USER_B);
    expect(await courses.listSubjects()).toHaveLength(0);
    asUser(USER_A);
    expect((await courses.listSubjects()).length).toBeGreaterThan(0);
  });

  it('rejects writing rows owned by somebody else (RLS INSERT)', async () => {
    asUser(USER_B);
    await expect(
      courses.createSubject({ title: 'gian lận', user_id: USER_A } as never),
    ).rejects.toThrow();
    asUser(USER_A);
  });

  it('rejects cross-owner parent references', async () => {
    const subjectA = (await courses.listSubjects())[0];
    asUser(USER_B);
    await expect(
      courses.createChapter({ subject_id: subjectA.id, title: 'Chương ăn cắp' }),
    ).rejects.toThrow();
    asUser(USER_A);
  });
});

describe('seed', () => {
  it('creates the two initial courses with full outlines', async () => {
    const result = await seedWorkspace();
    expect(result.seeded).toBe(true);

    const subjects = await courses.listSubjects();
    const titles = subjects.map((s) => s.title);
    expect(titles).toContain('Python for Data Science');
    expect(titles).toContain('Introduction to Artificial Intelligence');

    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const chapters = await courses.listChapters(python.id);
    expect(chapters).toHaveLength(9);
    expect(chapters[0].position).toBe(1);
    expect(chapters[8].position).toBe(9);

    const index = await lessons.listCourseLessonIndex(python.id);
    expect(index.length).toBe(42);
    const published = index.filter((l) => l.status === 'published');
    expect(published).toHaveLength(1);
    expect(published[0].title).toBe('Vectorization');
  });

  it('is idempotent', async () => {
    const before = (await courses.listSubjects()).length;
    const again = await seedWorkspace();
    expect(again.seeded).toBe(false);
    expect((await courses.listSubjects()).length).toBe(before);
  });

  it('stores sample lesson content, objectives and inline questions in the database', async () => {
    const subjects = await courses.listSubjects();
    const ai = subjects.find((s) => s.title.includes('Artificial Intelligence'))!;
    const index = await lessons.listCourseLessonIndex(ai.id);
    const sample = index.find((l) => l.title === 'Probability foundations')!;
    const lesson = await lessons.getLesson(sample.lesson_id);
    expect(lesson?.content_markdown).toContain('P(A \\cup B)');
    expect(lesson?.objectives.length).toBe(4);
    expect(lesson?.key_concepts.length).toBeGreaterThan(3);

    const inline = await quizzes.ensureInlineQuiz({
      subject_id: ai.id,
      chapter_id: sample.chapter_id,
      lesson_id: sample.lesson_id,
      lesson_title: sample.title,
    });
    const items = await quizzes.listQuestionsWithOptions(inline.id);
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.question.embed_key)).toEqual([
      'prob-conditional', 'prob-bayes', 'prob-independence',
    ]);
  });
});

describe('CRUD + ordering', () => {
  it('creates, updates, reorders and deletes a course/chapter/lesson chain', async () => {
    const subject = await courses.createSubject({ title: 'Khoá thử nghiệm', category: 'Test' });
    const c1 = await courses.createChapter({ subject_id: subject.id, title: 'Chương 1' });
    const c2 = await courses.createChapter({ subject_id: subject.id, title: 'Chương 2' });
    expect([c1.position, c2.position]).toEqual([1, 2]);

    await courses.reorderChapters([c2.id, c1.id]);
    const reordered = await courses.listChapters(subject.id);
    expect(reordered.map((c) => c.title)).toEqual(['Chương 2', 'Chương 1']);

    const lesson = await lessons.createLesson({
      chapter_id: c1.id,
      title: 'Bài 1',
      content_markdown: '# Xin chào\n\nCông thức $a^2+b^2=c^2$.',
    });
    const saved = await lessons.updateLesson(lesson.id, { title: 'Bài 1 đã sửa', status: 'published' });
    expect(saved.title).toBe('Bài 1 đã sửa');
    expect(saved.status).toBe('published');

    const copy = await lessons.duplicateLesson(lesson.id);
    expect(copy.title).toContain('bản sao');
    expect(copy.content_markdown).toBe(lesson.content_markdown);
    expect(copy.status).toBe('draft');

    await lessons.deleteLesson(copy.id);
    await courses.deleteSubject(subject.id);
    // cascade removes chapters + lessons
    expect(await courses.listChapters(subject.id)).toHaveLength(0);
    expect(await lessons.getLesson(lesson.id)).toBeNull();
  });

  it('rejects invalid data via CHECK constraints', async () => {
    await expect(courses.createSubject({ title: '   ' })).rejects.toThrow();
    const subject = await courses.createSubject({ title: 'Ràng buộc' });
    const chapter = await courses.createChapter({ subject_id: subject.id, title: 'C' });
    await expect(
      lessons.createLesson({ chapter_id: chapter.id, title: 'L', estimated_minutes: 0 }),
    ).rejects.toThrow();
    await courses.deleteSubject(subject.id);
  });
});

describe('quiz engine + immutable history', () => {
  it('grades an attempt, keeps aggregates in sync and preserves old attempts', async () => {
    const subjects = await courses.listSubjects();
    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const [quiz] = await quizzes.listQuizzes(python.id);
    const items = await quizzes.listQuestionsWithOptions(quiz.id);
    expect(items.length).toBe(5);

    const attempt = await attempts.startAttempt({
      quiz, subjectId: python.id, items, kind: 'quiz', title: quiz.title,
    });
    expect(attempt.question_count).toBe(5);

    // Answer the first 3 correctly, the 4th wrongly, leave the 5th blank.
    for (const [i, item] of items.slice(0, 4).entries()) {
      const correctIds = item.options.filter((o) => o.is_correct).map((o) => o.id);
      const wrongId = item.options.find((o) => !o.is_correct)?.id;
      const response =
        item.question.type === 'short'
          ? { text: i < 3 ? (item.question.answer_key.accepted?.[0] ?? '') : 'sai bét' }
          : { option_ids: i < 3 ? correctIds : [wrongId!] };
      await attempts.recordAnswer({ attemptId: attempt.id, item, response });
    }

    const submitted = await attempts.submitAttempt(attempt, 123);
    expect(submitted.status).toBe('submitted');
    expect(submitted.answered_count).toBe(4);
    expect(submitted.correct_count).toBe(3);
    expect(Number(submitted.score_percent)).toBe(60);
    expect(submitted.duration_seconds).toBe(123);

    // A retry must create a NEW attempt and leave the first untouched.
    const second = await attempts.startAttempt({
      quiz, subjectId: python.id, items, kind: 'quiz', title: quiz.title,
    });
    expect(second.id).not.toBe(attempt.id);
    for (const item of items) {
      const response =
        item.question.type === 'short'
          ? { text: item.question.answer_key.accepted?.[0] ?? '' }
          : { option_ids: item.options.filter((o) => o.is_correct).map((o) => o.id) };
      await attempts.recordAnswer({ attemptId: second.id, item, response });
    }
    const secondSubmitted = await attempts.submitAttempt(second, 60);
    expect(Number(secondSubmitted.score_percent)).toBe(100);

    const original = await attempts.getAttempt(attempt.id);
    expect(Number(original!.score_percent)).toBe(60);
    expect(original!.correct_count).toBe(3);

    const history = await attempts.listAttemptHistory({ subjectId: python.id });
    expect(history.length).toBe(2);

    const detail = await attempts.getAttemptDetail(attempt.id);
    expect(detail!.answers).toHaveLength(4);
    const wrong = detail!.answers.find((a) => !a.is_correct)!;
    expect(wrong.question_snapshot.prompt_markdown.length).toBeGreaterThan(0);
    expect(wrong.question_snapshot.options.length).toBeGreaterThan(1);
  });

  it('keeps history intact when the source question is deleted', async () => {
    const subjects = await courses.listSubjects();
    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const quiz = await quizzes.createQuiz({ subject_id: python.id, title: 'Quiz tạm' });
    const created = await quizzes.createQuestion(
      { quiz_id: quiz.id, subject_id: python.id },
      {
        type: 'single',
        prompt_markdown: 'Câu hỏi tạm?',
        explanation_markdown: 'Giải thích',
        difficulty: 'easy',
        tags: [],
        answer_key: {},
        options: [
          { label_markdown: 'Đúng', is_correct: true },
          { label_markdown: 'Sai', is_correct: false },
        ],
      },
    );
    const attempt = await attempts.startAttempt({
      quiz, subjectId: python.id, items: [created], kind: 'quiz', title: quiz.title,
    });
    await attempts.recordAnswer({
      attemptId: attempt.id,
      item: created,
      response: { option_ids: [created.options[1].id] },
    });
    await attempts.submitAttempt(attempt, 10);

    await quizzes.deleteQuestion(created.question.id);
    const detail = await attempts.getAttemptDetail(attempt.id);
    expect(detail!.answers).toHaveLength(1);
    expect(detail!.answers[0].question_id).toBeNull();
    expect(detail!.answers[0].question_snapshot.prompt_markdown).toBe('Câu hỏi tạm?');
    expect(detail!.answers[0].is_correct).toBe(false);
    await quizzes.deleteQuiz(quiz.id);
  });

  it('records inline practice answers without overwriting earlier mistakes', async () => {
    const subjects = await courses.listSubjects();
    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const index = await lessons.listCourseLessonIndex(python.id);
    const sample = index.find((l) => l.title === 'Vectorization')!;
    const inline = await quizzes.ensureInlineQuiz({
      subject_id: python.id, chapter_id: sample.chapter_id,
      lesson_id: sample.lesson_id, lesson_title: sample.title,
    });
    const items = await quizzes.listQuestionsWithOptions(inline.id);
    const target = items[0];
    const wrongOption = target.options.find((o) => !o.is_correct)!;
    const rightOption = target.options.find((o) => o.is_correct)!;

    const first = await attempts.recordInlineAnswer({
      quiz: inline, items, item: target, response: { option_ids: [wrongOption.id] },
    });
    expect(first.is_correct).toBe(false);

    const second = await attempts.recordInlineAnswer({
      quiz: inline, items, item: target, response: { option_ids: [rightOption.id] },
    });
    expect(second.is_correct).toBe(true);
    expect(second.attempt_id).not.toBe(first.attempt_id);

    const preserved = await attempts.listAttemptAnswers(first.attempt_id);
    expect(preserved[0].is_correct).toBe(false);

    const latest = await attempts.loadInlineAnswers(inline.id);
    expect(latest.get(target.question.id)?.is_correct).toBe(true);

    // The latest answer is correct, so the question has left the mistake list…
    let mistakes = await attempts.listMistakes();
    expect(mistakes.some((m) => m.answer.source_question_id === target.question.id)).toBe(false);

    // …until it is answered wrongly again (a fresh practice session).
    await attempts.recordInlineAnswer({
      quiz: inline, items, item: target, response: { option_ids: [wrongOption.id] },
    });
    mistakes = await attempts.listMistakes();
    expect(mistakes.some((m) => m.answer.source_question_id === target.question.id)).toBe(true);

    // Retrying a mistake creates a review attempt, originals untouched.
    const entry = mistakes.find((m) => m.answer.source_question_id === target.question.id)!;
    const review = await attempts.startReviewAttempt([entry]);
    expect(review.kind).toBe('review');
    expect(review.question_count).toBe(1);
    await attempts.recordAnswer({
      attemptId: review.id,
      item: {
        question: { ...target.question },
        options: target.options,
      },
      response: { option_ids: [rightOption.id] },
    });
    const reviewSubmitted = await attempts.submitAttempt(review, 15);
    expect(Number(reviewSubmitted.score_percent)).toBe(100);
    expect((await attempts.getAttempt(first.attempt_id))!.status).toBe('submitted');
  });
});

describe('progress, notes, bookmarks, search, analytics', () => {
  it('tracks lesson progress and resume point', async () => {
    const subjects = await courses.listSubjects();
    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const index = await lessons.listCourseLessonIndex(python.id);
    const lesson = index[0];

    const opened = await progress.touchLesson({
      lessonId: lesson.lesson_id, subjectId: python.id, title: lesson.title,
    });
    expect(opened.status).toBe('in_progress');

    const done = await progress.setLessonStatus({
      lessonId: lesson.lesson_id, subjectId: python.id, title: lesson.title, status: 'completed',
    });
    expect(done.status).toBe('completed');
    expect(done.completed_at).not.toBeNull();

    const reopened = await progress.setLessonStatus({
      lessonId: lesson.lesson_id, subjectId: python.id, title: lesson.title, status: 'in_progress',
    });
    expect(reopened.completed_at).toBeNull();

    const stats = await courses.listSubjectStats();
    const pythonStats = stats.find((s) => s.subject_id === python.id)!;
    expect(Number(pythonStats.lesson_count)).toBe(42);
    expect(Number(pythonStats.chapter_count)).toBe(9);
    expect(Number(pythonStats.attempt_count)).toBeGreaterThanOrEqual(2);
  });

  it('stores notes and bookmarks', async () => {
    const subjects = await courses.listSubjects();
    const python = subjects.find((s) => s.title === 'Python for Data Science')!;
    const index = await lessons.listCourseLessonIndex(python.id);
    const lesson = index[0];

    const note = await notes.createNote({ lesson_id: lesson.lesson_id }, 'Ghi chú **quan trọng**');
    expect(note.content_markdown).toContain('quan trọng');
    const updated = await notes.updateNote(note.id, 'Đã sửa');
    expect(updated.content_markdown).toBe('Đã sửa');
    expect(await notes.listNotes({ lesson_id: lesson.lesson_id })).toHaveLength(1);

    const bookmark = await notes.toggleBookmark({ lessonId: lesson.lesson_id, label: lesson.title });
    expect(bookmark).not.toBeNull();
    const removed = await notes.toggleBookmark({ lessonId: lesson.lesson_id, label: lesson.title });
    expect(removed).toBeNull();
    await notes.deleteNote(note.id);
  });

  it('searches titles and lesson content in PostgreSQL', async () => {
    const byTitle = await searchContent('Vectorization');
    expect(byTitle.some((r) => r.entity_type === 'lesson')).toBe(true);

    const byContent = await searchContent('broadcasting');
    expect(byContent.length).toBeGreaterThan(0);

    const byCourse = await searchContent('Artificial');
    expect(byCourse.some((r) => r.entity_type === 'subject')).toBe(true);
  });

  it('returns real activity buckets (no fabricated data)', async () => {
    const days = await activityByDay(14);
    expect(days).toHaveLength(14);
    const today = days[days.length - 1];
    expect(Number(today.total)).toBeGreaterThan(0);
    expect(Number(today.lessons_opened)).toBeGreaterThan(0);
  });

  it('grades every question type correctly', () => {
    // 'single' questions carry exactly one correct option (enforced by the
    // question validator); 'multiple' ones may carry several.
    const singleOptions = [
      { id: 'a', is_correct: true },
      { id: 'b', is_correct: false },
      { id: 'c', is_correct: false },
    ];
    const multiOptions = [
      { id: 'a', is_correct: true },
      { id: 'b', is_correct: false },
      { id: 'c', is_correct: true },
    ];
    expect(gradeAnswer({ type: 'single', answer_key: {}, options: singleOptions }, { option_ids: ['a'] })).toBe(true);
    expect(gradeAnswer({ type: 'single', answer_key: {}, options: singleOptions }, { option_ids: ['b'] })).toBe(false);
    expect(gradeAnswer({ type: 'multiple', answer_key: {}, options: multiOptions }, { option_ids: ['a', 'c'] })).toBe(true);
    expect(gradeAnswer({ type: 'multiple', answer_key: {}, options: multiOptions }, { option_ids: ['a'] })).toBe(false);
    expect(gradeAnswer({ type: 'multiple', answer_key: {}, options: multiOptions }, { option_ids: ['a', 'b', 'c'] })).toBe(false);
    expect(gradeAnswer({ type: 'boolean', answer_key: {}, options: singleOptions.slice(0, 2) }, { option_ids: ['a'] })).toBe(true);
    expect(gradeAnswer({ type: 'short', answer_key: { accepted: ['ddof'] }, options: [] }, { text: ' DDOF ' })).toBe(true);
    expect(gradeAnswer({ type: 'short', answer_key: { accepted: ['0.3'] }, options: [] }, { text: '0,3' })).toBe(true);
    expect(gradeAnswer({ type: 'short', answer_key: { accepted: ['x'] }, options: [] }, { text: '' })).toBe(false);
    expect(questionToGradable({ type: 'single', answer_key: {} }, multiOptions).options).toHaveLength(3);
  });
});
