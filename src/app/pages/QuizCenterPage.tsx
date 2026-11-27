import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ListChecks, MoreVertical, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react';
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
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { QuizFormDialog } from '@/features/quizzes/QuizFormDialog';
import { deleteQuiz } from '@/features/quizzes/api';
import { useChapters, useQuizzes, useSubjects, useSubjectStats, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { quizSettings } from '@/features/quizzes/api';
import { subjectColor, subjectIcon } from '@/lib/subject-appearance';
import { errorMessage } from '@/lib/utils';
import type { QuizRow } from '@/types/database';

export default function QuizCenterPage() {
  const navigate = useNavigate();
  const subjectsQuery = useSubjects();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  // Chapters of the active subject are only needed for the create dialog.
  const [formSubjectId, setFormSubjectId] = React.useState<string | undefined>(undefined);
  const activeChaptersQuery = useChapters(formSubjectId);

  const statsQuery = useSubjectStats();
  const quizzesQuery = useQuizzes();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<QuizRow | null>(null);
  const [deleting, setDeleting] = React.useState<QuizRow | null>(null);
  const [filter, setFilter] = React.useState('');

  const quizzes = (quizzesQuery.data ?? []).filter((quiz) =>
    filter.trim() ? quiz.title.toLowerCase().includes(filter.trim().toLowerCase()) : true,
  );
  const statsById = React.useMemo(
    () => new Map((statsQuery.data ?? []).map((row) => [row.subject_id, row])),
    [statsQuery.data],
  );
  const subjectTitle = React.useMemo(
    () => new Map((subjectsQuery.data ?? []).map((subject) => [subject.id, subject])),
    [subjectsQuery.data],
  );

  if (quizzesQuery.error) return <ErrorState error={quizzesQuery.error} onRetry={quizzesQuery.refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trung tâm kiểm tra"
        description="Tạo và làm các bài kiểm tra theo khoá học hoặc chương; mỗi lượt làm bài là một bản ghi lịch sử riêng."
        action={
          <Button
            onClick={() => {
              setEditing(null);
              setFormSubjectId(undefined);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" /> Tạo quiz
          </Button>
        }
      />

      <div className="flex items-center gap-2">
        <label className="relative flex w-full max-w-sm items-center">
          <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Tìm quiz theo tên…"
            className="h-9 w-full rounded-md border border-input bg-surface pl-8 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <span className="ml-auto text-xs text-muted-foreground">{quizzes.length} quiz</span>
      </div>

      {quizzesQuery.isLoading ? (
        <LoadingState label="Đang tải quiz…" />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Chưa có quiz nào"
          description="Tạo quiz đầu tiên, hoặc mở một bài học để thêm câu hỏi tương tác ngay trong bài."
          action={
            <Button onClick={() => { setEditing(null); setFormSubjectId(undefined); setFormOpen(true); }}>
              <Plus className="size-4" /> Tạo quiz
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => {
            const subject = subjectTitle.get(quiz.subject_id);
            const color = subjectColor(subject?.color);
            const Icon = subjectIcon(subject?.icon);
            const settings = quizSettings(quiz);
            const stat = statsById.get(quiz.subject_id);
            return (
              <Card key={quiz.id}>
                <CardContent className="flex flex-wrap items-center gap-3 py-3.5">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${color.soft} ${color.text}`}>
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link to={`/quiz/${quiz.id}/edit`} className="truncate text-sm font-semibold hover:text-primary">
                        {quiz.title}
                      </Link>
                      <Badge variant="outline" className="text-2xs">
                        {quiz.scope === 'chapter' ? 'Theo chương' : 'Theo khoá học'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {subject?.title ?? '—'}
                      {quiz.description ? ` · ${quiz.description}` : ''}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-2xs text-muted-foreground">
                      <Badge variant="secondary" className="text-2xs">{settings.shuffle_questions ? 'Tráo câu' : 'Thứ tự cố định'}</Badge>
                      {settings.question_count && <Badge variant="secondary" className="text-2xs">Lấy {settings.question_count} câu</Badge>}
                      {settings.time_limit_seconds && <Badge variant="secondary" className="text-2xs">Giới hạn {Math.round(settings.time_limit_seconds / 60)} phút</Badge>}
                      {stat && stat.attempt_count > 0 && (
                        <Badge variant="outline" className="text-2xs">
                          {stat.attempt_count} lượt · TB {Math.round(stat.avg_score)}%
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button size="sm" onClick={() => navigate(`/quiz/${quiz.id}/run`)}>
                      <Play className="size-3.5" /> Làm quiz
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Tuỳ chọn quiz ${quiz.title}`}>
                          <MoreVertical className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => navigate(`/quiz/${quiz.id}/edit`)}>
                          <Pencil className="size-3.5" /> Quản lý câu hỏi
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setEditing(quiz);
                            setFormSubjectId(quiz.subject_id);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-3.5" /> Sửa cài đặt
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onClick={() => setDeleting(quiz)}>
                          <Trash2 className="size-3.5" /> Xoá quiz
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <QuizFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        existing={editing}
        defaultSubjectId={formSubjectId}
        subjects={(subjectsQuery.data ?? []).map((subject) => ({ id: subject.id, title: subject.title }))}
        chapters={(activeChaptersQuery.data ?? []).map((chapter) => ({ id: chapter.id, title: chapter.title, subject_id: chapter.subject_id }))}
        onSaved={(saved) => {
          invalidate('quizzes', 'subjects');
          toast({ title: editing ? 'Đã cập nhật quiz' : 'Đã tạo quiz', description: saved.title, variant: 'success' });
          if (!editing) navigate(`/quiz/${saved.id}/edit`);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá quiz?"
        description={`"${deleting?.title ?? ''}" cùng câu hỏi sẽ bị xoá. Các lượt làm bài cũ vẫn được giữ trong lịch sử học tập.`}
        confirmLabel="Xoá quiz"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteQuiz(deleting.id);
            invalidate('quizzes', 'questions');
            toast({ title: 'Đã xoá quiz', variant: 'success' });
            setDeleting(null);
          } catch (error) {
            toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
          }
        }}
      />
    </div>
  );
}
