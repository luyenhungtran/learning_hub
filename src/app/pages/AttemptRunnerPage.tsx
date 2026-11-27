import * as React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { AttemptRunner } from '@/features/quizzes/AttemptRunner';
import { type QuestionWithOptions } from '@/features/quizzes/api';
import { getAttempt, quizSettingsForAttempt } from '@/features/quizzes/attempt-runner-data';

/**
 * Generic runner route. Works for standalone quizzes and for mistake-review
 * sessions: the presentation items are frozen snapshots handed over through
 * router state, so a review session never depends on live rows.
 */
export default function AttemptRunnerPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const location = useLocation();

  const routedState = (location.state ?? null) as {
    items?: QuestionWithOptions[];
    kind?: 'quiz' | 'review';
  } | null;

  const [state, setState] = React.useState<
    | { status: 'loading' }
    | { status: 'error'; error: unknown }
    | { status: 'ready'; attempt: NonNullable<Awaited<ReturnType<typeof getAttempt>>>; items: QuestionWithOptions[]; kind: 'quiz' | 'review'; timeLimit: number | null }
  >({ status: 'loading' });

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const attempt = await getAttempt(attemptId ?? '');
        if (!alive) return;
        if (!attempt) {
          setState({ status: 'error', error: new Error('Không tìm thấy lượt làm bài.') });
          return;
        }
        if (attempt.status !== 'in_progress') {
          setState({ status: 'error', error: new Error('Lượt làm bài này đã được nộp — mở lại từ trang kết quả hoặc lịch sử.') });
          return;
        }

        let items = routedState?.items ?? null;
        let timeLimit: number | null = null;
        if (!items || items.length === 0) {
          // No routed snapshots (e.g. page refresh in quiz mode): rebuild from
          // the live question bank using the attempt's stored order.
          const rebuilt = await quizSettingsForAttempt(attempt);
          if (!alive) return;
          items = rebuilt.items;
          timeLimit = rebuilt.timeLimitSeconds;
        }
        if (!items || items.length === 0) {
          setState({ status: 'error', error: new Error('Không dựng lại được câu hỏi của lượt làm bài.') });
          return;
        }

        const kind = routedState?.kind ?? (attempt.kind === 'review' ? 'review' : 'quiz');
        if (!alive) return;
        setState({ status: 'ready', attempt, items, kind, timeLimit });
      } catch (error) {
        if (alive) setState({ status: 'error', error });
      }
    })();
    return () => {
      alive = false;
    };
  }, [attemptId, routedState?.items, routedState?.kind]);

  if (state.status === 'loading') return <LoadingState label="Đang mở lượt làm bài…" />;
  if (state.status === 'error') {
    return (
      <div className="space-y-4">
        <ErrorState error={state.error} />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.history.back()}>Quay lại</Button>
          <Link to="/history" className="text-sm font-medium text-primary hover:underline">Lịch sử làm bài</Link>
        </div>
      </div>
    );
  }

  const { attempt, items, kind, timeLimit } = state;
  const optionOrder = new Map<string, string[]>(
    attempt.question_snapshot.map((snapshot) => [snapshot.question_id, snapshot.option_order]),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 py-3">
          <p className="text-sm font-semibold">{attempt.title}</p>
          {kind === 'review' && (
            <span className="flex items-center gap-1 text-2xs text-warning">
              <AlertTriangle className="size-3" /> Bài ôn từ các câu trả lời sai — lịch sử cũ vẫn được giữ nguyên.
            </span>
          )}
          <Link to="/history" className="ml-auto text-xs font-medium text-primary hover:underline">
            Lịch sử làm bài
          </Link>
        </CardContent>
      </Card>

      <AttemptRunner
        attempt={attempt}
        items={items}
        optionOrder={optionOrder}
        timeLimitSeconds={timeLimit}
        kind={kind}
      />
    </div>
  );
}
