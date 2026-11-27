import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, History, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ProgressRing } from '@/components/charts/Charts';
import { QuestionCard, type QuestionView } from '@/features/quizzes/QuestionCard';
import { getQuiz, quizSettings } from '@/features/quizzes/api';
import { useAttemptDetail, useAttemptHistory } from '@/hooks/queries';
import { formatDateTime, formatDuration } from '@/lib/utils';

/** Result + review page of one submitted attempt (quiz, inline or review). */
export default function QuizResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const detailQuery = useAttemptDetail(attemptId);
  const historyQuery = useAttemptHistory({ limit: 50 });

  const [passScore, setPassScore] = React.useState<number | null>(null);
  React.useEffect(() => {
    const quizId = detailQuery.data?.attempt.quiz_id;
    if (!quizId) {
      setPassScore(null);
      return;
    }
    void getQuiz(quizId).then((quiz) => setPassScore(quiz ? quizSettings(quiz).pass_score : null));
  }, [detailQuery.data?.attempt.quiz_id]);

  if (detailQuery.error) return <ErrorState error={detailQuery.error} onRetry={detailQuery.refetch} />;
  if (detailQuery.isLoading) return <LoadingState label="Đang tải kết quả…" />;

  const detail = detailQuery.data;
  if (!detail || detail.attempt.status === 'in_progress') {
    return (
      <ErrorState
        error={new Error('Lượt làm bài chưa được nộp hoặc không tồn tại.')}
        onRetry={() => navigate('/history')}
      />
    );
  }

  const { attempt, answers, overview } = detail;
  const score = Math.round(attempt.score_percent);
  const passed = passScore === null ? null : score >= passScore;

  const answeredIds = new Set(answers.map((answer) => answer.source_question_id));
  const unansweredOrder = attempt.question_snapshot
    .map((snapshot, index) => ({ snapshot, index }))
    .filter(({ snapshot }) => !answeredIds.has(snapshot.question_id));

  const previousAttempts = (historyQuery.data ?? []).filter(
    (row) => row.quiz_id === attempt.quiz_id && row.attempt_id !== attempt.id && attempt.quiz_id !== null,
  );

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="flex flex-col gap-5 py-5 sm:flex-row sm:items-center">
          <ProgressRing value={score} size={110} strokeWidth={10} label={passed === null ? undefined : passed ? 'Đạt' : 'Chưa đạt'} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight">{overview?.quiz_title ?? attempt.title}</h1>
              <Badge variant={attempt.kind === 'review' ? 'warning' : 'secondary'} className="text-2xs">
                {attempt.kind === 'review' ? 'Ôn tập câu sai' : attempt.kind === 'inline' ? 'Luyện tập' : 'Quiz'}
              </Badge>
              {passed !== null && (
                <Badge variant={passed ? 'success' : 'destructive'} className="text-2xs">
                  {passed ? 'Đạt điểm chuẩn' : `Không đạt điểm chuẩn ${passScore}%`}
                </Badge>
              )}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><CheckCircle2 className="size-3.5 text-success" /> {attempt.correct_count}/{attempt.question_count} câu đúng</span>
              <span className="flex items-center gap-1"><XCircle className="size-3.5 text-destructive" /> {attempt.question_count - attempt.correct_count} câu sai / bỏ trống</span>
              <span className="flex items-center gap-1"><Clock className="size-3.5" /> {formatDuration(attempt.duration_seconds)}</span>
              <span className="flex items-center gap-1"><History className="size-3.5" /> Nộp lúc {formatDateTime(attempt.submitted_at)}</span>
            </p>
            {overview?.subject_title && (
              <p className="text-xs text-muted-foreground">Khoá học: {overview.subject_title}</p>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            {attempt.quiz_id && (
              <Button onClick={() => navigate(`/quiz/${attempt.quiz_id}/run`)}>
                <RotateCcw className="size-4" /> Làm lại quiz (lượt mới)
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/history')}>Lịch sử làm bài</Button>
          </div>
        </CardContent>
      </Card>

      {previousAttempts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Trophy className="size-4 text-primary" /> Các lượt làm bài khác của quiz này
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {previousAttempts.slice(0, 6).map((row) => (
                <li key={row.attempt_id}>
                  <Link
                    to={`/history/${row.attempt_id}`}
                    className="flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-xs transition hover:bg-secondary"
                  >
                    <span>{formatDateTime(row.submitted_at)}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {Math.round(row.score_percent)}% ({row.correct_count}/{row.question_count})
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Xem lại từng câu trả lời</h2>
        {answers.map((answer) => (
          <QuestionCard
            key={answer.id}
            question={{
              id: answer.source_question_id,
              type: answer.question_snapshot.type,
              prompt_markdown: answer.question_snapshot.prompt_markdown,
              explanation_markdown: answer.question_snapshot.explanation_markdown,
              difficulty: answer.question_snapshot.difficulty,
              tags: answer.question_snapshot.tags,
              answer_key: answer.question_snapshot.answer_key ?? {},
              options: answer.question_snapshot.options.map((option) => ({
                id: option.id,
                label_markdown: option.label_markdown,
                is_correct: option.is_correct,
              })),
            } satisfies QuestionView}
            mode="readonly"
            previousResponse={answer.response}
            previousCorrect={answer.is_correct}
          />
        ))}

        {unansweredOrder.map(({ index }) => (
          <div
            key={`unanswered-${index}`}
            className="flex items-center gap-3 rounded-lg border border-dashed border-border px-4 py-3 text-xs text-muted-foreground"
          >
            <XCircle className="size-4 text-muted-foreground" />
            Câu {index + 1} — không có câu trả lời (được tính là sai).
          </div>
        ))}
      </div>
    </div>
  );
}
