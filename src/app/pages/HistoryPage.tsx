import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, Eye, History as HistoryIcon, ShieldAlert, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ScoreTrendLine } from '@/components/charts/Charts';
import { PageHeader } from '@/components/layout/PageHeader';
import { useActivity, useAttemptHistory, useSubjects } from '@/hooks/queries';
import { formatDateTime, formatDuration, percent } from '@/lib/utils';

const KIND_LABELS: Record<string, string> = {
  quiz: 'Quiz',
  review: 'Ôn tập',
  inline: 'Luyện tập',
};

const ACTIVITY_LABELS: Record<string, string> = {
  lesson_opened: 'Mở bài học',
  lesson_completed: 'Hoàn thành bài học',
  lesson_reopened: 'Học lại bài',
  quiz_submitted: 'Nộp quiz',
  review_submitted: 'Nộp bài ôn tập',
  course_created: 'Tạo khoá học',
  lesson_created: 'Tạo bài học',
  note_created: 'Tạo ghi chú',
  bookmark_created: 'Đánh dấu bài học',
};

/** Learning history: all quiz attempts (append-only) + recent activity feed. */
export default function HistoryPage() {
  const navigate = useNavigate();
  const attemptsQuery = useAttemptHistory({ limit: 100 });
  const subjectsQuery = useSubjects();
  const activityQuery = useActivity(30);

  const [subjectFilter, setSubjectFilter] = React.useState('all');
  const [kindFilter, setKindFilter] = React.useState<'all' | 'quiz' | 'review'>('all');

  const attempts = (attemptsQuery.data ?? []).filter((attempt) => {
    if (subjectFilter !== 'all' && attempt.subject_id !== subjectFilter) return false;
    if (kindFilter !== 'all' && attempt.kind !== kindFilter) return false;
    return true;
  });

  const quizAttempts = (attemptsQuery.data ?? []).filter((attempt) => attempt.kind === 'quiz');
  const trend = [...quizAttempts].reverse().map((attempt) => Math.round(attempt.score_percent));
  const avg = quizAttempts.length
    ? Math.round(quizAttempts.reduce((sum, attempt) => sum + attempt.score_percent, 0) / quizAttempts.length)
    : null;
  const totalSeconds = (attemptsQuery.data ?? []).reduce((sum, attempt) => sum + attempt.duration_seconds, 0);

  if (attemptsQuery.error) return <ErrorState error={attemptsQuery.error} onRetry={attemptsQuery.refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lịch sử học tập"
        description="Mọi lượt làm bài đều được lưu thành bản ghi riêng — mở lại bất kỳ lượt nào để xem toàn bộ câu trả lời."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="size-4 text-primary" /> Xu hướng điểm quiz ({quizAttempts.length} lượt)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attemptsQuery.isLoading ? <LoadingState label="" className="py-8" /> : <ScoreTrendLine scores={trend} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Thống kê nhanh</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="flex justify-between"><span className="text-muted-foreground">Lượt làm bài</span><span className="font-semibold tabular-nums">{(attemptsQuery.data ?? []).length}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Điểm trung bình</span><span className="font-semibold tabular-nums">{avg === null ? '—' : `${avg}%`}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Tổng thời gian làm bài</span><span className="font-semibold tabular-nums">{formatDuration(totalSeconds)}</span></p>
            <p className="flex justify-between"><span className="text-muted-foreground">Bài ôn tập</span><span className="font-semibold tabular-nums">{(attemptsQuery.data ?? []).filter((a) => a.kind === 'review').length}</span></p>
            <Button variant="outline" size="sm" className="mt-1 w-full" onClick={() => navigate('/review')}>
              <ShieldAlert className="size-3.5" /> Ôn lại các câu sai
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={subjectFilter}
          onChange={(event) => setSubjectFilter(event.target.value)}
          className="h-9 rounded-md border border-input bg-surface px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Lọc theo khoá học"
        >
          <option value="all">Tất cả khoá học</option>
          {(subjectsQuery.data ?? []).map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.title}</option>
          ))}
        </select>
        <div className="flex overflow-hidden rounded-md border border-input">
          {(['all', 'quiz', 'review'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setKindFilter(value)}
              className={`px-3 py-1.5 text-xs font-medium transition ${kindFilter === value ? 'bg-primary text-primary-foreground' : 'bg-surface text-muted-foreground hover:bg-secondary'}`}
            >
              {value === 'all' ? 'Tất cả' : KIND_LABELS[value]}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-muted-foreground">{attempts.length} lượt làm bài</span>
      </div>

      {attemptsQuery.isLoading ? (
        <LoadingState label="Đang tải lịch sử…" />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="Chưa có lượt làm bài nào"
          description="Hãy hoàn thành một quiz trong Trung tâm kiểm tra hoặc trả lời câu hỏi tương tác trong bài học."
          action={<Button onClick={() => navigate('/quiz')}>Đến trung tâm kiểm tra</Button>}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {attempts.map((attempt) => (
                <li key={attempt.attempt_id}>
                  <Link
                    to={`/history/${attempt.attempt_id}`}
                    className="flex flex-wrap items-center gap-3 px-4 py-3 transition hover:bg-secondary/60"
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                        attempt.score_percent >= 70
                          ? 'bg-success/15 text-success'
                          : attempt.score_percent >= 40
                            ? 'bg-warning/15 text-warning'
                            : 'bg-destructive/15 text-destructive'
                      }`}
                    >
                      {Math.round(attempt.score_percent)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{attempt.quiz_title}</p>
                      <p className="truncate text-2xs text-muted-foreground">
                        {attempt.subject_title ?? '—'} · {formatDateTime(attempt.submitted_at)} ·{' '}
                        {attempt.correct_count}/{attempt.question_count} đúng
                      </p>
                    </div>
                    <Badge variant={attempt.kind === 'review' ? 'warning' : 'outline'} className="text-2xs">
                      {KIND_LABELS[attempt.kind] ?? attempt.kind}
                    </Badge>
                    <span className="hidden w-20 shrink-0 items-center justify-end gap-1 text-2xs text-muted-foreground sm:flex">
                      <Timer className="size-3" /> {formatDuration(attempt.duration_seconds)}
                    </span>
                    <span className="w-14 shrink-0 text-right text-2xs text-muted-foreground">
                      {percent(attempt.correct_count, attempt.question_count)}%
                    </span>
                    <Eye className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Nhật ký hoạt động gần đây</CardTitle>
        </CardHeader>
        <CardContent>
          {(activityQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">Chưa có hoạt động nào.</p>
          ) : (
            <ul className="space-y-1.5">
              {(activityQuery.data ?? []).map((event) => (
                <li key={event.id} className="flex items-center gap-2 text-xs">
                  <Badge variant="secondary" className="shrink-0 text-2xs">{ACTIVITY_LABELS[event.kind] ?? event.kind}</Badge>
                  <span className="min-w-0 flex-1 truncate">{event.title || '—'}</span>
                  <span className="shrink-0 text-2xs text-muted-foreground">{formatDateTime(event.occurred_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
