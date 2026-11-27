import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BookMarked,
  Brain,
  CheckCircle2,
  History as HistoryIcon,
  ListChecks,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { ActivityHeatmap, BarList, ProgressRing } from '@/components/charts/Charts';
import {
  useActivity,
  useActivityByDay,
  useAllLessons,
  useAttemptHistory,
  usePreferences,
  useSubjectStats,
  useSubjects,
} from '@/hooks/queries';
import { useAuth } from '@/features/auth/AuthContext';
import { streakFromDays } from '@/features/analytics/api';
import { subjectColor, subjectIcon } from '@/lib/subject-appearance';
import { formatDateTime, percent, relativeTime } from '@/lib/utils';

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

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const subjectsQuery = useSubjects();
  const statsQuery = useSubjectStats();
  const lessonsQuery = useAllLessons();
  const attemptsQuery = useAttemptHistory({ limit: 5 });
  const activityQuery = useActivity(12);
  const daysQuery = useActivityByDay(84);
  const preferencesQuery = usePreferences();

  const loading =
    subjectsQuery.isLoading || statsQuery.isLoading || lessonsQuery.isLoading || attemptsQuery.isLoading;
  const error = subjectsQuery.error ?? statsQuery.error ?? lessonsQuery.error ?? attemptsQuery.error;

  const subjects = subjectsQuery.data ?? [];
  const statsById = React.useMemo(
    () => new Map((statsQuery.data ?? []).map((row) => [row.subject_id, row])),
    [statsQuery.data],
  );

  if (error) return <ErrorState error={error} onRetry={() => { subjectsQuery.refetch(); statsQuery.refetch(); }} />;
  if (loading) return <LoadingState label="Đang tải bảng tin học tập…" />;

  const lessons = lessonsQuery.data ?? [];
  const completed = lessons.filter((lesson) => lesson.progress_status === 'completed').length;
  const attempts = (attemptsQuery.data ?? []).filter((attempt) => attempt.kind === 'quiz');
  const avgScore = attempts.length
    ? Math.round(attempts.reduce((sum, attempt) => sum + attempt.score_percent, 0) / attempts.length)
    : null;
  const overall = percent(completed, lessons.length);
  const streak = streakFromDays(daysQuery.data ?? []);
  const resumeLesson = lessons.find((lesson) => lesson.lesson_id === preferencesQuery.data?.last_lesson_id);

  const quizAttemptsAll = (attemptsQuery.data ?? []).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Xin chào{preferencesQuery.data?.display_name ? `, ${preferencesQuery.data.display_name}` : ''} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tài khoản <span className="font-medium text-foreground">{user?.email}</span> · Bảng tin tổng quan về tiến độ của bạn.
          </p>
        </div>
        {resumeLesson && (
          <Button onClick={() => navigate(`/lessons/${resumeLesson.lesson_id}`)}>
            <Play className="size-4" /> Học tiếp: {resumeLesson.title.slice(0, 34)}
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Khoá học', value: subjects.length, icon: BookOpen },
          { label: 'Bài học', value: lessons.length, icon: BookMarked },
          { label: 'Đã hoàn thành', value: completed, icon: CheckCircle2 },
          { label: 'Quiz đã nộp', value: quizAttemptsAll, icon: ListChecks },
          { label: 'Điểm quiz TB', value: avgScore === null ? '—' : `${avgScore}%`, icon: TrendingUp },
          { label: 'Streak hiện tại', value: `${streak.current} ngày`, icon: Brain },
        ].map((stat) => (
          <Card key={stat.label} className="py-3">
            <CardContent className="px-3.5">
              <p className="flex items-center gap-1.5 text-2xs font-medium uppercase tracking-wide text-muted-foreground">
                <stat.icon className="size-3.5" /> {stat.label}
              </p>
              <p className="mt-1.5 text-lg font-semibold tabular-nums">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Overall progress */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Target className="size-4 text-primary" /> Tiến độ tổng thể
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-center py-1">
              <ProgressRing value={overall} size={116} strokeWidth={10} label={`${completed}/${lessons.length} bài`} />
            </div>
            <BarList
              items={subjects.slice(0, 5).map((subject) => {
                const stat = statsById.get(subject.id);
                return {
                  label: subject.title,
                  value: stat?.completed_lesson_count ?? 0,
                  max: stat?.lesson_count ?? 0,
                  color: subjectColor(subject.color).bar,
                };
              })}
              emptyLabel="Chưa có khoá học nào."
            />
          </CardContent>
        </Card>

        {/* Activity heatmap */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="size-4 text-primary" /> Hoạt động 12 tuần qua
            </CardTitle>
            <span className="text-2xs text-muted-foreground">
              Streak dài nhất: <span className="font-semibold text-foreground">{streak.longest}</span> ngày
            </span>
          </CardHeader>
          <CardContent>
            {daysQuery.isLoading ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Đang tải biểu đồ…</p>
            ) : (
              <ActivityHeatmap days={daysQuery.data ?? []} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Continue + courses */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm">Khoá học đang theo đuổi</CardTitle>
            <Link to="/courses" className="text-xs font-medium text-primary hover:underline">
              Tất cả khoá học
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {subjects.length === 0 && (
              <p className="text-xs text-muted-foreground">Chưa có khoá học — hãy tạo khoá đầu tiên.</p>
            )}
            {subjects.slice(0, 4).map((subject) => {
              const stat = statsById.get(subject.id);
              const Icon = subjectIcon(subject.icon);
              const color = subjectColor(subject.color);
              const progressPct = percent(stat?.completed_lesson_count ?? 0, stat?.lesson_count ?? 0);
              return (
                <Link
                  key={subject.id}
                  to={`/courses/${subject.id}`}
                  className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition hover:border-primary/40 hover:bg-accent/40"
                >
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${color.soft} ${color.text}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{subject.title}</p>
                    <p className="text-2xs text-muted-foreground">
                      {stat?.chapter_count ?? 0} chương · {stat?.lesson_count ?? 0} bài ·{' '}
                      {stat?.completed_lesson_count ?? 0} hoàn thành
                    </p>
                    <Progress value={progressPct} className="mt-1.5 h-1.5" indicatorClassName={color.bar} />
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <HistoryIcon className="size-4 text-primary" /> Hoạt động gần đây
            </CardTitle>
            <Link to="/history" className="text-xs font-medium text-primary hover:underline">
              Lịch sử đầy đủ
            </Link>
          </CardHeader>
          <CardContent>
            {(activityQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa có hoạt động nào được ghi nhận. Hãy mở một bài học để bắt đầu.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {(activityQuery.data ?? []).map((event) => (
                  <li key={event.id} className="flex items-start gap-2.5 text-sm">
                    <Badge variant="secondary" className="mt-0.5 shrink-0 text-2xs">
                      {ACTIVITY_LABELS[event.kind] ?? event.kind}
                    </Badge>
                    <span className="min-w-0 flex-1 truncate text-foreground/90">{event.title || '—'}</span>
                    <span className="shrink-0 text-2xs text-muted-foreground">{relativeTime(event.occurred_at)}</span>
                  </li>
                ))}
              </ul>
            )}

            {attempts.length > 0 && (
              <div className="mt-4 border-t border-border pt-3">
                <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Lượt làm bài gần nhất
                </p>
                <ul className="space-y-2">
                  {attempts.slice(0, 3).map((attempt) => (
                    <li key={attempt.attempt_id}>
                      <Link
                        to={`/history/${attempt.attempt_id}`}
                        className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition hover:bg-secondary"
                      >
                        <span className="truncate font-medium">{attempt.quiz_title}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {Math.round(attempt.score_percent)}% · {formatDateTime(attempt.submitted_at)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
