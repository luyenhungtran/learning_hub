import * as React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { useAllLessons, useSubjects } from '@/hooks/queries';
import { subjectColor, subjectIcon } from '@/lib/subject-appearance';
import { cn, formatMinutes, relativeTime } from '@/lib/utils';
import type { ProgressStatus } from '@/types/database';

const PROGRESS_META: Record<ProgressStatus, { label: string; icon: React.ComponentType<{ className?: string }>; className: string }> = {
  not_started: { label: 'Chưa học', icon: Circle, className: 'text-muted-foreground' },
  in_progress: { label: 'Đang học', icon: CircleDot, className: 'text-warning' },
  completed: { label: 'Hoàn thành', icon: CheckCircle2, className: 'text-success' },
};

export default function AllLessonsPage() {
  const lessonsQuery = useAllLessons();
  const subjectsQuery = useSubjects();

  const [subjectFilter, setSubjectFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | ProgressStatus>('all');
  const [search, setSearch] = React.useState('');

  const lessons = lessonsQuery.data ?? [];

  const filtered = lessons.filter((lesson) => {
    if (subjectFilter !== 'all' && lesson.subject_id !== subjectFilter) return false;
    if (statusFilter !== 'all' && lesson.progress_status !== statusFilter) return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      if (!lesson.title.toLowerCase().includes(needle) && !lesson.description.toLowerCase().includes(needle)) {
        return false;
      }
    }
    return true;
  });

  if (lessonsQuery.error) return <ErrorState error={lessonsQuery.error} onRetry={lessonsQuery.refetch} />;
  if (lessonsQuery.isLoading) return <LoadingState label="Đang tải danh sách bài học…" />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tất cả bài học"
        description="Mục lục phẳng của mọi khoá học — tìm nhanh bài học theo tiến độ hoặc từ khoá."
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Lọc theo tên bài học…"
          className="h-9 w-full max-w-xs rounded-md border border-input bg-surface px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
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
          {(['all', 'not_started', 'in_progress', 'completed'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={cn(
                'px-2.5 py-1.5 text-xs font-medium transition',
                statusFilter === value ? 'bg-primary text-primary-foreground' : 'bg-surface text-muted-foreground hover:bg-secondary',
              )}
            >
              {value === 'all' ? 'Tất cả' : PROGRESS_META[value].label}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length}/{lessons.length} bài học
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Không có bài học khớp bộ lọc"
          description="Thử đổi khoá học, trạng thái hoặc từ khoá tìm kiếm."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {filtered.map((lesson) => (
                <li key={lesson.lesson_id}>
                  <Link
                    to={`/lessons/${lesson.lesson_id}`}
                    className="flex items-center gap-3 px-4 py-3 transition hover:bg-secondary/60"
                  >
                    <ProgressIcon status={lesson.progress_status} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{lesson.title}</p>
                      <p className="truncate text-2xs text-muted-foreground">
                        {lesson.subject_title} · {lesson.chapter_title}
                      </p>
                    </div>
                    <SubjectDot subjectId={lesson.subject_id} title={lesson.subject_title} colorId={lesson.subject_color} iconId={lesson.subject_icon} />
                    <Badge variant={lesson.status === 'published' ? 'secondary' : 'outline'} className="hidden shrink-0 text-2xs sm:inline">
                      {lesson.status === 'published' ? 'Đã XB' : 'Nháp'}
                    </Badge>
                    <span className="hidden w-20 shrink-0 text-right text-2xs text-muted-foreground sm:block">
                      {formatMinutes(lesson.estimated_minutes)}
                    </span>
                    <span className="hidden w-24 shrink-0 text-right text-2xs text-muted-foreground md:block">
                      {lesson.last_accessed_at ? relativeTime(lesson.last_accessed_at) : 'chưa mở'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ProgressIcon({ status }: { status: ProgressStatus }) {
  const meta = PROGRESS_META[status];
  const Icon = meta.icon;
  return <Icon className={cn('size-4 shrink-0', meta.className)} />;
}

function SubjectDot({ subjectId, title, colorId, iconId }: { subjectId: string; title: string; colorId: string; iconId: string }) {
  const Icon = subjectIcon(iconId);
  const color = subjectColor(colorId);
  return (
    <span title={title} className={`hidden shrink-0 rounded p-1 ${color.soft} ${color.text} sm:block`}>
      <Link to={`/courses/${subjectId}`} aria-label={`Mở khoá học ${title}`}>
        <Icon className="size-3.5" />
      </Link>
    </span>
  );
}
