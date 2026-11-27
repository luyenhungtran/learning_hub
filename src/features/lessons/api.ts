import { db } from '@/lib/db';
import { unwrap } from '@/lib/db/types';
import { persistOrder } from '@/features/courses/api';
import type { LessonIndexRow, LessonRow } from '@/types/database';

export async function getLesson(id: string): Promise<LessonRow | null> {
  return unwrap(await db().from('lessons').select().eq('id', id).maybeSingle(), 'Tải bài học');
}

export async function listLessonsByChapter(chapterId: string): Promise<LessonRow[]> {
  return unwrap(
    await db().from('lessons').select().eq('chapter_id', chapterId).order('position'),
    'Tải bài học của chương',
  );
}

/** Flattened, ordered lesson list of a course (drives sidebar + prev/next). */
export async function listCourseLessonIndex(subjectId: string): Promise<LessonIndexRow[]> {
  const rows = unwrap(
    await db()
      .from('lesson_index')
      .select()
      .eq('subject_id', subjectId)
      .order('chapter_position')
      .order('position'),
    'Tải mục lục khoá học',
  );
  return rows;
}

export async function listAllLessons(): Promise<LessonIndexRow[]> {
  return unwrap(
    await db()
      .from('lesson_index')
      .select()
      .order('subject_title')
      .order('chapter_position')
      .order('position'),
    'Tải toàn bộ bài học',
  );
}

export async function createLesson(
  input: Pick<LessonRow, 'chapter_id' | 'title'> & Partial<LessonRow>,
): Promise<LessonRow> {
  return unwrap(await db().from('lessons').insert(input).single(), 'Tạo bài học');
}

export async function updateLesson(id: string, patch: Partial<LessonRow>): Promise<LessonRow> {
  return unwrap(await db().from('lessons').update(patch).eq('id', id).single(), 'Lưu bài học');
}

export async function deleteLesson(id: string): Promise<void> {
  unwrap(await db().from('lessons').delete().eq('id', id), 'Xoá bài học');
}

export async function reorderLessons(ids: string[]): Promise<void> {
  await persistOrder('lessons', ids);
}

export async function duplicateLesson(id: string): Promise<LessonRow> {
  const source = await getLesson(id);
  if (!source) throw new Error('Không tìm thấy bài học để nhân bản.');
  const copy = unwrap(
    await db()
      .from('lessons')
      .insert({
        chapter_id: source.chapter_id,
        title: `${source.title} (bản sao)`,
        description: source.description,
        content_markdown: source.content_markdown,
        objectives: source.objectives,
        key_concepts: source.key_concepts,
        summary_markdown: source.summary_markdown,
        estimated_minutes: source.estimated_minutes,
        status: 'draft',
      })
      .single(),
    'Nhân bản bài học',
  );

  // Copy embedded questions into the duplicated lesson's inline quiz so the
  // clone is fully functional (answers/history are intentionally not copied).
  const sourceQuizzes = unwrap(
    await db().from('quizzes').select().eq('lesson_id', id).eq('kind', 'inline'),
    'Tải câu hỏi nhúng',
  );
  for (const quiz of sourceQuizzes) {
    const newQuiz = unwrap(
      await db()
        .from('quizzes')
        .insert({
          subject_id: quiz.subject_id,
          chapter_id: quiz.chapter_id,
          lesson_id: copy.id,
          scope: 'lesson',
          kind: 'inline',
          title: quiz.title,
        })
        .single(),
      'Nhân bản bộ câu hỏi nhúng',
    );
    const questions = unwrap(
      await db().from('questions').select().eq('quiz_id', quiz.id).order('position'),
      'Tải câu hỏi',
    );
    for (const question of questions) {
      const newQuestion = unwrap(
        await db()
          .from('questions')
          .insert({
            quiz_id: newQuiz.id,
            subject_id: question.subject_id,
            chapter_id: question.chapter_id,
            lesson_id: copy.id,
            embed_key: question.embed_key,
            type: question.type,
            prompt_markdown: question.prompt_markdown,
            explanation_markdown: question.explanation_markdown,
            difficulty: question.difficulty,
            tags: question.tags,
            answer_key: question.answer_key,
          })
          .single(),
        'Nhân bản câu hỏi',
      );
      const options = unwrap(
        await db().from('question_options').select().eq('question_id', question.id).order('position'),
        'Tải đáp án',
      );
      if (options.length) {
        unwrap(
          await db()
            .from('question_options')
            .insert(
              options.map((option) => ({
                question_id: newQuestion.id,
                label_markdown: option.label_markdown,
                is_correct: option.is_correct,
                position: option.position,
              })),
            ),
          'Nhân bản đáp án',
        );
      }
    }
  }
  return copy;
}

export interface LessonNeighbours {
  previous: LessonIndexRow | null;
  next: LessonIndexRow | null;
  index: number;
  total: number;
}

export function findNeighbours(lessons: LessonIndexRow[], lessonId: string): LessonNeighbours {
  const index = lessons.findIndex((l) => l.lesson_id === lessonId);
  return {
    previous: index > 0 ? lessons[index - 1] : null,
    next: index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null,
    index,
    total: lessons.length,
  };
}
