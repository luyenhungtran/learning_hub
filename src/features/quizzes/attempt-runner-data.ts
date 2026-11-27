import { getQuiz, listQuestionsWithOptions, quizSettings, type QuestionWithOptions } from '@/features/quizzes/api';
import { getAttempt } from '@/features/quizzes/attempts';

export { getAttempt };

export interface AttemptRunnerBootstrap {
  items: QuestionWithOptions[];
  timeLimitSeconds: number | null;
}

/**
 * Rebuilds the presentation items for an in-progress attempt without routed
 * state (e.g. a page refresh during a quiz run): the attempt's
 * `question_snapshot` fixes question + option order, and live rows provide
 * the current content.
 */
export async function quizSettingsForAttempt(attempt: NonNullable<Awaited<ReturnType<typeof getAttempt>>>): Promise<AttemptRunnerBootstrap> {
  const quiz = attempt.quiz_id ? await getQuiz(attempt.quiz_id) : null;
  const settings = quiz ? quizSettings(quiz) : null;
  const timeLimitSeconds = settings?.time_limit_seconds ?? null;

  const order = attempt.question_snapshot;
  if (order.length === 0) return { items: [], timeLimitSeconds };

  const live = await listQuestionsWithOptions(attempt.quiz_id ?? '');
  const byId = new Map(live.map((item) => [item.question.id, item]));

  const items: QuestionWithOptions[] = [];
  for (const snapshot of order) {
    const found = byId.get(snapshot.question_id);
    if (!found) continue; // question deleted after the attempt started
    const ordered = snapshot.option_order
      .map((optionId) => found.options.find((option) => option.id === optionId))
      .filter((option): option is (typeof found.options)[number] => Boolean(option));
    items.push({ question: found.question, options: ordered.length ? ordered : found.options });
  }
  return { items, timeLimitSeconds };
}
