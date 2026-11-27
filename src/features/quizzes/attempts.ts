import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import { gradeAnswer, isAnswered, questionToGradable } from './grading';
import { quizSettings, type QuestionWithOptions } from './api';
import { logActivity } from '@/features/progress/api';
import { shuffle } from '@/lib/utils';
import type {
  AnswerResponse,
  AttemptAnswerRow,
  AttemptKind,
  AttemptOverviewRow,
  QuestionSnapshot,
  QuizAttemptRow,
  QuizRow,
} from '@/types/database';

/**
 * Attempt lifecycle. Attempts are append-only history: submitting never
 * mutates a previous attempt, and retrying always creates a new one.
 * Aggregate counters are recomputed by a database trigger, so the client
 * never writes score fields directly.
 */

export function buildQuestionSnapshot(item: QuestionWithOptions): QuestionSnapshot {
  const { question, options } = item;
  return {
    id: question.id,
    type: question.type,
    prompt_markdown: question.prompt_markdown,
    explanation_markdown: question.explanation_markdown,
    difficulty: question.difficulty,
    tags: question.tags,
    image_path: question.image_path,
    answer_key: question.answer_key ?? {},
    options: options.map((o) => ({
      id: o.id,
      label_markdown: o.label_markdown,
      is_correct: o.is_correct,
    })),
    lesson_id: question.lesson_id,
    chapter_id: question.chapter_id,
    subject_id: question.subject_id,
  };
}

export interface StartAttemptParams {
  quiz: QuizRow | null;
  subjectId: string | null;
  items: QuestionWithOptions[];
  kind: AttemptKind;
  title: string;
  randomize?: boolean;
}

export async function startAttempt(params: StartAttemptParams): Promise<QuizAttemptRow> {
  const settings = params.quiz ? quizSettings(params.quiz) : null;
  let items = params.items;

  if (params.randomize ?? settings?.shuffle_questions) {
    items = shuffle(items);
  }
  const limit = settings?.question_count;
  if (limit && limit > 0 && limit < items.length) {
    items = items.slice(0, limit);
  }

  const shuffleOptions = params.randomize ? false : (settings?.shuffle_options ?? false);
  const snapshot = items.map(({ question, options }) => ({
    question_id: question.id,
    option_order: (shuffleOptions ? shuffle(options) : options).map((o) => o.id),
  }));

  return unwrap(
    await db()
      .from('quiz_attempts')
      .insert({
        quiz_id: params.quiz?.id ?? null,
        subject_id: params.subjectId,
        kind: params.kind,
        status: 'in_progress',
        title: params.title,
        question_snapshot: snapshot,
        question_count: items.length,
        started_at: new Date().toISOString(),
      })
      .single(),
    'Bắt đầu lượt làm bài',
  );
}

export interface RecordAnswerParams {
  attemptId: string;
  item: QuestionWithOptions;
  response: AnswerResponse;
  flagged?: boolean;
  timeSpentSeconds?: number;
  /**
   * Overrides the live FK column. Review attempts replay frozen snapshots whose
   * original question may since have been deleted — pass null in that case.
   */
  liveQuestionId?: string | null;
}

export async function recordAnswer(params: RecordAnswerParams): Promise<AttemptAnswerRow> {
  const { question, options } = params.item;
  const correct = gradeAnswer(questionToGradable(question, options), params.response);
  return unwrap(
    await db()
      .from('attempt_answers')
      .upsert(
        {
          attempt_id: params.attemptId,
          question_id: params.liveQuestionId === undefined ? question.id : params.liveQuestionId,
          source_question_id: question.id,
          question_snapshot: buildQuestionSnapshot(params.item),
          response: params.response,
          is_correct: correct,
          is_flagged: params.flagged ?? false,
          time_spent_seconds: Math.max(0, Math.round(params.timeSpentSeconds ?? 0)),
          answered_at: new Date().toISOString(),
        },
        { onConflict: 'attempt_id,source_question_id' },
      )
      .single(),
    'Lưu câu trả lời',
  );
}

export async function setFlag(attemptId: string, sourceQuestionId: string, flagged: boolean): Promise<void> {
  unwrap(
    await db()
      .from('attempt_answers')
      .update({ is_flagged: flagged })
      .eq('attempt_id', attemptId)
      .eq('source_question_id', sourceQuestionId),
    'Đánh dấu câu hỏi',
  );
}

/** Ensures a flagged-but-unanswered question still has a row to carry the flag. */
export async function flagUnanswered(
  attemptId: string,
  item: QuestionWithOptions,
  flagged: boolean,
): Promise<void> {
  const existing = unwrap(
    await db()
      .from('attempt_answers')
      .select()
      .eq('attempt_id', attemptId)
      .eq('source_question_id', item.question.id)
      .maybeSingle(),
    'Tải câu trả lời',
  );
  if (existing) {
    await setFlag(attemptId, item.question.id, flagged);
    return;
  }
  unwrap(
    await db().from('attempt_answers').insert({
      attempt_id: attemptId,
      question_id: item.question.id,
      source_question_id: item.question.id,
      question_snapshot: buildQuestionSnapshot(item),
      response: {},
      is_correct: false,
      is_flagged: flagged,
    }),
    'Đánh dấu câu hỏi',
  );
}

export async function submitAttempt(
  attempt: QuizAttemptRow,
  durationSeconds: number,
): Promise<QuizAttemptRow> {
  const submitted = unwrap(
    await db()
      .from('quiz_attempts')
      .update({
        status: 'submitted',
        submitted_at: new Date().toISOString(),
        duration_seconds: Math.max(0, Math.round(durationSeconds)),
      })
      .eq('id', attempt.id)
      .single(),
    'Nộp bài',
  );
  // Re-read so the trigger-computed aggregates are authoritative.
  const fresh = unwrap(
    await db().from('quiz_attempts').select().eq('id', attempt.id).single(),
    'Tải kết quả',
  );
  await logActivity({
    kind: submitted.kind === 'review' ? 'review_submitted' : 'quiz_submitted',
    subject_id: fresh.subject_id,
    attempt_id: fresh.id,
    title: fresh.title,
    meta: {
      score: fresh.score_percent,
      correct: fresh.correct_count,
      total: fresh.question_count,
      duration_seconds: fresh.duration_seconds,
    },
  });
  return fresh;
}

export async function abandonAttempt(attemptId: string): Promise<void> {
  unwrap(
    await db().from('quiz_attempts').update({ status: 'abandoned' }).eq('id', attemptId),
    'Huỷ lượt làm bài',
  );
}

export async function getAttempt(id: string): Promise<QuizAttemptRow | null> {
  return unwrap(await db().from('quiz_attempts').select().eq('id', id).maybeSingle(), 'Tải lượt làm bài');
}

export async function listAttemptAnswers(attemptId: string): Promise<AttemptAnswerRow[]> {
  return unwrap(
    await db().from('attempt_answers').select().eq('attempt_id', attemptId).order('answered_at'),
    'Tải câu trả lời',
  );
}

export interface AttemptDetail {
  attempt: QuizAttemptRow;
  answers: AttemptAnswerRow[];
  overview: AttemptOverviewRow | null;
}

export async function getAttemptDetail(id: string): Promise<AttemptDetail | null> {
  const attempt = await getAttempt(id);
  if (!attempt) return null;
  const answers = await listAttemptAnswers(id);
  const overview = unwrap(
    await db().from('attempt_overview').select().eq('attempt_id', id).maybeSingle(),
    'Tải thông tin lượt làm bài',
  );
  return { attempt, answers, overview };
}

export async function listAttemptHistory(options?: {
  subjectId?: string;
  kinds?: AttemptKind[];
  limit?: number;
}): Promise<AttemptOverviewRow[]> {
  let query = db()
    .from('attempt_overview')
    .select()
    .in('kind', options?.kinds ?? ['quiz', 'review'])
    .eq('status', 'submitted');
  if (options?.subjectId) query = query.eq('subject_id', options.subjectId);
  query = query.order('started_at', { ascending: false });
  if (options?.limit) query = query.limit(options.limit);
  return unwrap(await query, 'Tải lịch sử làm bài');
}

export async function findOpenAttempt(quizId: string, kind: AttemptKind): Promise<QuizAttemptRow | null> {
  return unwrap(
    await db()
      .from('quiz_attempts')
      .select()
      .eq('quiz_id', quizId)
      .eq('kind', kind)
      .eq('status', 'in_progress')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    'Tải lượt làm bài đang mở',
  );
}

// ---------------------------------------------------------------------------
// Inline lesson practice
//
// Every graded answer is immutable: re-answering a question that already has a
// graded answer closes the current practice session and opens a new one, so a
// previous mistake is never overwritten.
// ---------------------------------------------------------------------------
export async function recordInlineAnswer(params: {
  quiz: QuizRow;
  items: QuestionWithOptions[];
  item: QuestionWithOptions;
  response: AnswerResponse;
}): Promise<AttemptAnswerRow> {
  let attempt = await findOpenAttempt(params.quiz.id, 'inline');
  const snapshotIds = new Set((attempt?.question_snapshot ?? []).map((s) => s.question_id));
  const missing = params.items.filter((i) => !snapshotIds.has(i.question.id));

  if (!attempt) {
    attempt = await startAttempt({
      quiz: params.quiz,
      subjectId: params.quiz.subject_id,
      items: params.items,
      kind: 'inline',
      title: params.quiz.title,
    });
  } else if (missing.length) {
    const snapshot = [
      ...attempt.question_snapshot,
      ...missing.map((i) => ({ question_id: i.question.id, option_order: i.options.map((o) => o.id) })),
    ];
    attempt = unwrap(
      await db()
        .from('quiz_attempts')
        .update({ question_snapshot: snapshot, question_count: snapshot.length })
        .eq('id', attempt.id)
        .single(),
      'Cập nhật phiên luyện tập',
    );
  }

  const existing = unwrap(
    await db()
      .from('attempt_answers')
      .select()
      .eq('attempt_id', attempt.id)
      .eq('source_question_id', params.item.question.id)
      .maybeSingle(),
    'Tải câu trả lời cũ',
  );

  if (existing && isAnswered(existing.response)) {
    // Preserve the old answer: close this session, start a fresh one.
    unwrap(
      await db()
        .from('quiz_attempts')
        .update({ status: 'submitted', submitted_at: new Date().toISOString() })
        .eq('id', attempt.id),
      'Đóng phiên luyện tập',
    );
    attempt = await startAttempt({
      quiz: params.quiz,
      subjectId: params.quiz.subject_id,
      items: params.items,
      kind: 'inline',
      title: params.quiz.title,
    });
  }

  return recordAnswer({ attemptId: attempt.id, item: params.item, response: params.response });
}

/** Latest answer per question across all practice sessions of a lesson. */
export async function loadInlineAnswers(quizId: string): Promise<Map<string, AttemptAnswerRow>> {
  const attempts = unwrap(
    await db().from('quiz_attempts').select().eq('quiz_id', quizId).eq('kind', 'inline'),
    'Tải phiên luyện tập',
  );
  const map = new Map<string, AttemptAnswerRow>();
  if (attempts.length === 0) return map;
  const answers = unwrap(
    await db()
      .from('attempt_answers')
      .select()
      .in('attempt_id', attempts.map((a) => a.id))
      .order('answered_at', { ascending: false }),
    'Tải câu trả lời nhúng',
  );
  for (const answer of answers) {
    if (!isAnswered(answer.response)) continue;
    if (!map.has(answer.source_question_id)) map.set(answer.source_question_id, answer);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Mistake review
// ---------------------------------------------------------------------------
export interface MistakeEntry {
  answer: AttemptAnswerRow;
  attempt: AttemptOverviewRow | null;
}

/**
 * All questions whose LATEST graded answer is wrong, newest first.
 * Attempts are append-only sessions, so a question may have a correct answer
 * in an older session and a wrong one in a newer session — only the most
 * recent answer decides whether it still needs review.
 */
export async function listMistakes(subjectId?: string): Promise<MistakeEntry[]> {
  let query = db().from('attempt_answers').select();
  query = query.order('answered_at', { ascending: false });
  const answers = unwrap(await query, 'Tải câu trả lời');
  const answered = answers.filter((a) => isAnswered(a.response));
  if (answered.length === 0) return [];

  // Latest answer per question, in newest-first order.
  const latestByQuestion = new Map<string, AttemptAnswerRow>();
  for (const answer of answered) {
    if (!latestByQuestion.has(answer.source_question_id)) {
      latestByQuestion.set(answer.source_question_id, answer);
    }
  }

  const wrongEntries = [...latestByQuestion.values()].filter(
    (answer) => !answer.is_correct && (!subjectId || answer.question_snapshot.subject_id === subjectId),
  );
  if (wrongEntries.length === 0) return [];

  // Sort newest first overall.
  wrongEntries.sort(
    (a, b) => new Date(b.answered_at).getTime() - new Date(a.answered_at).getTime(),
  );

  const attemptIds = [...new Set(wrongEntries.map((a) => a.attempt_id))];
  const overviews = unwrap(
    await db().from('attempt_overview').select().in('attempt_id', attemptIds),
    'Tải thông tin lượt làm bài',
  );
  const overviewMap = new Map(overviews.map((o) => [o.attempt_id, o]));

  return wrongEntries.map((answer) => ({
    answer,
    attempt: overviewMap.get(answer.attempt_id) ?? null,
  }));
}

/**
 * Retries selected mistakes as a brand-new attempt of kind 'review'.
 * The original attempts and answers are left untouched.
 */
export async function startReviewAttempt(entries: MistakeEntry[]): Promise<QuizAttemptRow> {
  const items: QuestionWithOptions[] = entries.map(({ answer }) => {
    const snapshot = answer.question_snapshot;
    return {
      question: {
        id: snapshot.id,
        user_id: answer.user_id,
        quiz_id: '',
        subject_id: snapshot.subject_id ?? '',
        chapter_id: snapshot.chapter_id,
        lesson_id: snapshot.lesson_id,
        embed_key: null,
        type: snapshot.type,
        prompt_markdown: snapshot.prompt_markdown,
        explanation_markdown: snapshot.explanation_markdown,
        difficulty: snapshot.difficulty,
        tags: snapshot.tags,
        image_path: snapshot.image_path,
        answer_key: snapshot.answer_key,
        position: 0,
        created_at: answer.answered_at,
        updated_at: answer.answered_at,
      },
      options: snapshot.options.map((option, index) => ({
        id: option.id,
        user_id: answer.user_id,
        question_id: snapshot.id,
        label_markdown: option.label_markdown,
        is_correct: option.is_correct,
        position: index + 1,
      })),
    };
  });

  const subjectId = items[0]?.question.subject_id || null;
  return startAttempt({
    quiz: null,
    subjectId,
    items,
    kind: 'review',
    title: `Ôn tập ${items.length} câu sai`,
  });
}
