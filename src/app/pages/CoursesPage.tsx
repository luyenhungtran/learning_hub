import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  ShieldQuestion,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { SubjectFormDialog } from '@/features/courses/SubjectFormDialog';
import { deleteSubject, movedIds, reorderSubjects } from '@/features/courses/api';
import { useSubjects, useSubjectStats, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { DIFFICULTY_LABELS, subjectColor, subjectIcon } from '@/lib/subject-appearance';
import { coverUrl } from '@/lib/storage/covers';
import { percent } from '@/lib/utils';
import type { SubjectRow } from '@/types/database';

export default function CoursesPage() {
  const subjectsQuery = useSubjects();
  const statsQuery = useSubjectStats();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubjectRow | null>(null);
  const [deleting, setDeleting] = React.useState<SubjectRow | null>(null);
  const [deleteBusy, setDeleteBusy] = React.useState(false);

  const subjects = subjectsQuery.data ?? [];
  const statsById = React.useMemo(
    () => new Map((statsQuery.data ?? []).map((row) => [row.subject_id, row])),
    [statsQuery.data],
  );

  const move = async (subject: SubjectRow, direction: -1 | 1) => {
    const ids = movedIds(subjects.map((s) => s.id), subject.id, direction);
    if (ids === subjects.map((s) => s.id)) return;
    try {
      await reorderSubjects(ids);
      invalidate('subjects');
    } catch (error) {
      toast({ title: 'Không đổi được thứ tự', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteSubject(deleting.id);
      toast({ title: 'Đã xoá khoá học', description: deleting.title, variant: 'success' });
      invalidate('subjects', 'lessons', 'quizzes', 'progress', 'activity');
      setDeleting(null);
    } catch (error) {
      toast({ title: 'Xoá khoá học thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    } finally {
      setDeleteBusy(false);
    }
  };

  if (subjectsQuery.error ?? statsQuery.error) {
    return <ErrorState error={subjectsQuery.error ?? statsQuery.error} onRetry={() => { subjectsQuery.refetch(); statsQuery.refetch(); }} />;
  }
  if (subjectsQuery.isLoading || statsQuery.isLoading) {
    return <LoadingState label="Đang tải khoá học…" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Khoá học của tôi"
        description="Quản lý các môn học, cấu trúc chương/bài và theo dõi tiến độ từng khoá."
        action={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="size-4" /> Tạo khoá học
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Chưa có khoá học nào"
          description="Tạo khoá học đầu tiên — ví dụ một môn bạn đang học. Hai khoá mẫu (Python for Data Science, Introduction to AI) được seed sẵn ở lần chạy đầu; nếu chưa thấy, kiểm tra trang Cài đặt."
          action={
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus className="size-4" /> Tạo khoá học
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject, index) => {
            const stat = statsById.get(subject.id);
            const Icon = subjectIcon(subject.icon);
            const color = subjectColor(subject.color);
            const progressPct = percent(stat?.completed_lesson_count ?? 0, stat?.lesson_count ?? 0);
            const cover = coverUrl(subject.cover_image_path);
            return (
              <Card key={subject.id} className="group overflow-hidden pt-0 transition hover:shadow-md">
                <Link to={`/courses/${subject.id}`} className="block">
                  <div className={`relative flex h-24 items-end p-3 ${color.soft}`}>
                    {cover ? (
                      <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />
                    ) : null}
                    <span
                      className={`relative flex size-10 items-center justify-center rounded-lg border bg-card ${color.border} ${color.text}`}
                    >
                      <Icon className="size-5" />
                    </span>
                  </div>
                </Link>
                <CardContent className="space-y-3 px-4 py-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link to={`/courses/${subject.id}`} className="block">
                        <h2 className="truncate text-sm font-semibold hover:text-primary">{subject.title}</h2>
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {subject.description || 'Chưa có mô tả.'}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Tuỳ chọn cho ${subject.title}`}>
                          <MoreVertical className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => { setEditing(subject); setFormOpen(true); }}
                        >
                          <Pencil className="size-3.5" /> Sửa thông tin
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void move(subject, -1)} disabled={index === 0}>
                          <ArrowUp className="size-3.5" /> Đưa lên
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void move(subject, 1)} disabled={index === subjects.length - 1}>
                          <ArrowDown className="size-3.5" /> Đưa xuống
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onClick={() => setDeleting(subject)}>
                          <Trash2 className="size-3.5" /> Xoá khoá học
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-2xs">{subject.category}</Badge>
                    <Badge variant="secondary" className="text-2xs">{DIFFICULTY_LABELS[subject.difficulty]}</Badge>
                    {stat && stat.quiz_count > 0 && (
                      <Badge variant="outline" className="text-2xs">
                        <ShieldQuestion className="size-3" /> {stat.quiz_count} quiz
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { icon: Layers, label: 'Chương', value: stat?.chapter_count ?? 0 },
                      { icon: BookOpen, label: 'Bài học', value: stat?.lesson_count ?? 0 },
                      { icon: Clock, label: 'Quiz', value: stat?.quiz_count ?? 0 },
                    ].map((item) => (
                      <div key={item.label} className="rounded-md bg-muted/50 px-1 py-1.5">
                        <p className="flex items-center justify-center gap-1 text-xs font-semibold tabular-nums">
                          <item.icon className="size-3 text-muted-foreground" /> {item.value}
                        </p>
                        <p className="text-2xs text-muted-foreground">{item.label}</p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-2xs text-muted-foreground">
                      <span>Tiến độ</span>
                      <span className="tabular-nums">
                        {stat?.completed_lesson_count ?? 0}/{stat?.lesson_count ?? 0} bài · {progressPct}%
                      </span>
                    </div>
                    <Progress value={progressPct} className="h-1.5" indicatorClassName={color.bar} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        existing={editing}
        onSaved={(saved) => {
          invalidate('subjects');
          toast({ title: editing ? 'Đã cập nhật khoá học' : 'Đã tạo khoá học', description: saved.title, variant: 'success' });
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá khoá học?"
        description={`"${deleting?.title ?? ''}" và toàn bộ chương, bài học, quiz, tiến độ liên quan sẽ bị xoá vĩnh viễn. Hành động này không thể hoàn tác.`}
        confirmLabel="Xoá vĩnh viễn"
        loading={deleteBusy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
