import * as React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { listQuestionsWithOptions } from '@/features/quizzes/api';
import { findOpenAttempt, startAttempt } from '@/features/quizzes/attempts';
import { useToast } from '@/components/ui/toast-context';

/**
 * Entry point of "Làm quiz": resumes an open attempt for this quiz or starts
 * a fresh one, then hands off to the generic attempt runner.
 */
export default function QuizRunPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { toast } = useToast();
  const [state, setState] = React.useState<{ status: 'loading' | 'error'; attemptId?: string; error?: unknown }>({
    status: 'loading',
  });

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // 1. Load quiz + live question bank.
        const { getQuiz } = await import('@/features/quizzes/api');
        const quiz = await getQuiz(quizId ?? '');
        if (!alive) return;
        if (!quiz) {
          setState({ status: 'error', error: new Error('Không tìm thấy quiz.') });
          return;
        }
        const items = await listQuestionsWithOptions(quiz.id);
        if (!alive) return;
        if (items.length === 0) {
          setState({ status: 'error', error: new Error('Quiz chưa có câu hỏi — hãy thêm câu hỏi trước.') });
          return;
        }

        // 2. Resume the open attempt if one exists, otherwise start a new one.
        const open = await findOpenAttempt(quiz.id, 'quiz');
        if (!alive) return;
        const attempt =
          open ??
          (await startAttempt({
            quiz,
            subjectId: quiz.subject_id,
            items,
            kind: 'quiz',
            title: quiz.title,
          }));
        setState({ status: 'loading', attemptId: attempt.id });
      } catch (error) {
        if (alive) setState({ status: 'error', error });
      }
    })();
    return () => {
      alive = false;
    };
  }, [quizId, toast]);

  if (state.status === 'error') {
    return (
      <ErrorState
        error={state.error}
        onRetry={() => setState({ status: 'loading' })}
      />
    );
  }
  if (state.attemptId) {
    return <Navigate to={`/run/${state.attemptId}`} replace />;
  }
  return <LoadingState label="Đang chuẩn bị lượt làm bài…" />;
}
