import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import { persistOrder } from '@/features/courses/api';
import type {
  QuestionOptionRow,
  QuestionRow,
  QuestionType,
  QuizRow,
  QuizSettings,
} from '@/types/database';

export interface QuestionWithOptions {
  question: QuestionRow;
  options: QuestionOptionRow[];
}

export const DEFAULT_QUIZ_SETTINGS: Required<
  Pick<QuizSettings, 'shuffle_questions' | 'shuffle_options' | 'pass_score'>
> & Pick<QuizSettings, 'question_count' | 'time_limit_seconds'> = {
  shuffle_questions: false,
  shuffle_options: false,
  pass_score: 70,
  question_count: null,
  time_limit_seconds: null,
};

export function quizSettings(quiz: Pick<QuizRow, 'settings'>): typeof DEFAULT_QUIZ_SETTINGS {
  return { ...DEFAULT_QUIZ_SETTINGS, ...(quiz.settings ?? {}) };
}

// ---------------------------------------------------------------------------
// Quizzes
// ---------------------------------------------------------------------------
export async function listQuizzes(subjectId?: string): Promise<QuizRow[]> {
  let query = db().from('quizzes').select().eq('kind', 'quiz');
  if (subjectId) query = query.eq('subject_id', subjectId);
  return unwrap(await query.order('created_at', { ascending: false }), 'Tải danh sách quiz');
}

export async function getQuiz(id: string): Promise<QuizRow | null> {
  return unwrap(await db().from('quizzes').select().eq('id', id).maybeSingle(), 'Tải quiz');
}

export async function createQuiz(
  input: Pick<QuizRow, 'subject_id' | 'title'> & Partial<QuizRow>,
): Promise<QuizRow> {
  return unwrap(await db().from('quizzes').insert(input).single(), 'Tạo quiz');
}

export async function updateQuiz(id: string, patch: Partial<QuizRow>): Promise<QuizRow> {
  return unwrap(await db().from('quizzes').update(patch).eq('id', id).single(), 'Cập nhật quiz');
}

export async function deleteQuiz(id: string): Promise<void> {
  unwrap(await db().from('quizzes').delete().eq('id', id), 'Xoá quiz');
}

/** The auto-managed container of questions embedded in a lesson (if any). */
export async function getInlineQuizForLesson(lessonId: string): Promise<QuizRow | null> {
  return unwrap(
    await db().from('quizzes').select().eq('lesson_id', lessonId).eq('kind', 'inline').maybeSingle(),
    'Tải bộ câu hỏi nhúng của bài học',
  );
}

/**
 * The auto-managed container holding questions embedded in a lesson body.
 * Created lazily the first time an inline question is authored.
 */
export async function ensureInlineQuiz(params: {
  subject_id: string;
  chapter_id: string;
  lesson_id: string;
  lesson_title: string;
}): Promise<QuizRow> {
  const existing = unwrap(
    await db()
      .from('quizzes')
      .select()
      .eq('lesson_id', params.lesson_id)
      .eq('kind', 'inline')
      .maybeSingle(),
    'Tải bộ câu hỏi nhúng',
  );
  if (existing) return existing;
  return unwrap(
    await db()
      .from('quizzes')
      .insert({
        subject_id: params.subject_id,
        chapter_id: params.chapter_id,
        lesson_id: params.lesson_id,
        scope: 'lesson',
        kind: 'inline',
        title: `Câu hỏi nhúng · ${params.lesson_title}`,
      })
      .single(),
    'Tạo bộ câu hỏi nhúng',
  );
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------
export async function listQuestions(quizId: string): Promise<QuestionRow[]> {
  return unwrap(
    await db().from('questions').select().eq('quiz_id', quizId).order('position'),
    'Tải câu hỏi',
  );
}

export async function listOptionsForQuestions(questionIds: string[]): Promise<QuestionOptionRow[]> {
  if (questionIds.length === 0) return [];
  return unwrap(
    await db()
      .from('question_options')
      .select()
      .in('question_id', questionIds)
      .order('position'),
    'Tải đáp án',
  );
}

export async function listQuestionsWithOptions(quizId: string): Promise<QuestionWithOptions[]> {
  const questions = await listQuestions(quizId);
  const options = await listOptionsForQuestions(questions.map((q) => q.id));
  return questions.map((question) => ({
    question,
    options: options.filter((o) => o.question_id === question.id),
  }));
}

export async function getQuestionWithOptions(id: string): Promise<QuestionWithOptions | null> {
  const question = unwrap(
    await db().from('questions').select().eq('id', id).maybeSingle(),
    'Tải câu hỏi',
  );
  if (!question) return null;
  const options = unwrap(
    await db().from('question_options').select().eq('question_id', id).order('position'),
    'Tải đáp án',
  );
  return { question, options };
}

export interface QuestionDraft {
  type: QuestionType;
  prompt_markdown: string;
  explanation_markdown: string;
  difficulty: QuestionRow['difficulty'];
  tags: string[];
  answer_key: QuestionRow['answer_key'];
  embed_key?: string | null;
  options: { id?: string; label_markdown: string; is_correct: boolean }[];
}

export async function createQuestion(
  scope: {
    quiz_id: string;
    subject_id: string;
    chapter_id?: string | null;
    lesson_id?: string | null;
  },
  draft: QuestionDraft,
): Promise<QuestionWithOptions> {
  const question = unwrap(
    await db()
      .from('questions')
      .insert({
        quiz_id: scope.quiz_id,
        subject_id: scope.subject_id,
        chapter_id: scope.chapter_id ?? null,
        lesson_id: scope.lesson_id ?? null,
        embed_key: draft.embed_key ?? null,
        type: draft.type,
        prompt_markdown: draft.prompt_markdown,
        explanation_markdown: draft.explanation_markdown,
        difficulty: draft.difficulty,
        tags: draft.tags,
        answer_key: draft.answer_key,
      })
      .single(),
    'Tạo câu hỏi',
  );
  const options = await replaceOptions(question.id, draft.options);
  return { question, options };
}

export async function updateQuestion(id: string, draft: QuestionDraft): Promise<QuestionWithOptions> {
  const question = unwrap(
    await db()
      .from('questions')
      .update({
        type: draft.type,
        prompt_markdown: draft.prompt_markdown,
        explanation_markdown: draft.explanation_markdown,
        difficulty: draft.difficulty,
        tags: draft.tags,
        answer_key: draft.answer_key,
        embed_key: draft.embed_key ?? null,
      })
      .eq('id', id)
      .single(),
    'Cập nhật câu hỏi',
  );
  const options = await replaceOptions(id, draft.options);
  return { question, options };
}

/**
 * Options are replaced as a set. Existing ids are preserved where possible so
 * historical references stay meaningful; removed options are deleted.
 */
async function replaceOptions(
  questionId: string,
  options: QuestionDraft['options'],
): Promise<QuestionOptionRow[]> {
  const existing = unwrap(
    await db().from('question_options').select().eq('question_id', questionId),
    'Tải đáp án hiện có',
  );
  const keepIds = new Set(options.map((o) => o.id).filter(Boolean) as string[]);
  const toDelete = existing.filter((o) => !keepIds.has(o.id)).map((o) => o.id);
  if (toDelete.length) {
    unwrap(await db().from('question_options').delete().in('id', toDelete), 'Xoá đáp án cũ');
  }
  const results: QuestionOptionRow[] = [];
  for (const [index, option] of options.entries()) {
    if (option.id && existing.some((o) => o.id === option.id)) {
      results.push(
        unwrap(
          await db()
            .from('question_options')
            .update({
              label_markdown: option.label_markdown,
              is_correct: option.is_correct,
              position: index + 1,
            })
            .eq('id', option.id)
            .single(),
          'Cập nhật đáp án',
        ),
      );
    } else {
      results.push(
        unwrap(
          await db()
            .from('question_options')
            .insert({
              question_id: questionId,
              label_markdown: option.label_markdown,
              is_correct: option.is_correct,
              position: index + 1,
            })
            .single(),
          'Tạo đáp án',
        ),
      );
    }
  }
  return results;
}

export async function deleteQuestion(id: string): Promise<void> {
  unwrap(await db().from('questions').delete().eq('id', id), 'Xoá câu hỏi');
}

export async function reorderQuestions(ids: string[]): Promise<void> {
  await persistOrder('questions', ids);
}

/** Validates a draft before it reaches the database. Returns field errors. */
export function validateQuestionDraft(draft: QuestionDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.prompt_markdown.trim()) errors.prompt = 'Nội dung câu hỏi không được để trống.';
  if (draft.type === 'short') {
    const accepted = (draft.answer_key.accepted ?? []).filter((a) => a.trim());
    if (accepted.length === 0) errors.answer = 'Cần ít nhất một đáp án được chấp nhận.';
  } else {
    if (draft.options.length < 2) errors.options = 'Cần tối thiểu 2 phương án.';
    if (draft.options.some((o) => !o.label_markdown.trim())) errors.options = 'Phương án không được để trống.';
    const correct = draft.options.filter((o) => o.is_correct).length;
    if (correct === 0) errors.options = 'Phải chọn ít nhất một đáp án đúng.';
    if ((draft.type === 'single' || draft.type === 'boolean') && correct !== 1) {
      errors.options = 'Câu hỏi một đáp án chỉ được có đúng 1 phương án đúng.';
    }
    if (draft.type === 'boolean' && draft.options.length !== 2) {
      errors.options = 'Câu hỏi Đúng/Sai phải có đúng 2 phương án.';
    }
  }
  return errors;
}
