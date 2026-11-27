import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  FileText,
  GripVertical,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { ChapterFormDialog } from '@/features/courses/ChapterFormDialog';
import { LessonFormDialog } from '@/features/courses/LessonFormDialog';
import {
  deleteChapter,
  movedIds,
  reorderChapters,
} from '@/features/courses/api';
import { movedIds as moveLessonIds } from '@/features/courses/api';
import {
  deleteLesson,
  duplicateLesson,
  listLessonsByChapter,
  reorderLessons,
} from '@/features/lessons/api';
import { useChapterStats, useChapters, useSubject, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { coverUrl } from '@/lib/storage/covers';
import { DIFFICULTY_LABELS, subjectColor, subjectIcon } from '@/lib/subject-appearance';
import { percent } from '@/lib/utils';
import type { ChapterRow, LessonRow } from '@/types/database';

export default function CourseDetailPage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const navigate = useNavigate();
  const subjectQuery = useSubject(subjectId);
  const chaptersQuery = useChapters(subjectId);
  const statsQuery = useChapterStats(subjectId);
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const [subjectFormOpen, setSubjectFormOpen] = React.useState(false);
  const [chapterForm, setChapterForm] = React.useState<{ open: boolean; existing: ChapterRow | null }>({ open: false, existing: null });
  const [lessonForm, setLessonForm] = React.useState<{ open: boolean; chapterId: string; existing: LessonRow | null }>({
    open: false,
    chapterId: '',
    existing: null,
  });
  const [chapterDeleting, setChapterDeleting] = React.useState<ChapterRow | null>(null);
  const [lessonDeleting, setLessonDeleting] = React.useState<LessonRow | null>(null);
  const [lessonsByChapter, setLessonsByChapter] = React.useState<Record<string, LessonRow[]>>({});
  const [busyChapter, setBusyChapter] = React.useState<string | null>(null);

  // Lessons are fetched per chapter (small, ordered, easy to reorder inline).
  const refreshLessons = React.useCallback(async () => {
    if (!chaptersQuery.data) return;
    const next: Record<string, LessonRow[]> = {};
    for (const chapter of chaptersQuery.data) {
      next[chapter.id] = await listLessonsByChapter(chapter.id);
    }
    setLessonsByChapter(next);
  }, [chaptersQuery.data]);

  React.useEffect(() => {
    void refreshLessons().catch((error) => {
      toast({ title: 'Không tải được danh sách bài học', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    });
  }, [refreshLessons, toast]);

  const statById = React.useMemo(
    () => new Map((statsQuery.data ?? []).map((row) => [row.chapter_id, row])),
    [statsQuery.data],
  );

  if (subjectQuery.error) return <ErrorState error={subjectQuery.error} onRetry={subjectQuery.refetch} />;
  if (subjectQuery.isLoading || chaptersQuery.isLoading) return <LoadingState label="Đang tải khoá học…" />;
  const subject = subjectQuery.data;
  if (!subject) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Không tìm thấy khoá học"
        description="Khoá học có thể đã bị xoá hoặc liên kết không đúng."
        action={<Button onClick={() => navigate('/courses')}>Về danh sách khoá học</Button>}
      />
    );
  }

  const chapters = chaptersQuery.data ?? [];
  const color = subjectColor(subject.color);
  const Icon = subjectIcon(subject.icon);
  const cover = coverUrl(subject.cover_image_path);

  const totalLessons = chapters.reduce((sum, chapter) => sum + (lessonsByChapter[chapter.id]?.length ?? 0), 0);
  const completedLessons = chapters.reduce(
    (sum, chapter) => sum + (statById.get(chapter.id)?.completed_lesson_count ?? 0),
    0,
  );

  const moveChapter = async (chapter: ChapterRow, direction: -1 | 1) => {
    const ids = movedIds(chapters.map((c) => c.id), chapter.id, direction);
    if (ids === chapters.map((c) => c.id)) return;
    try {
      await reorderChapters(ids);
      invalidate('chapters');
    } catch (error) {
      toast({ title: 'Không đổi được thứ tự chương', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const moveLesson = async (chapter: ChapterRow, lesson: LessonRow, direction: -1 | 1) => {
    const lessons = lessonsByChapter[chapter.id] ?? [];
    const ids = moveLessonIds(lessons.map((l) => l.id), lesson.id, direction);
    if (ids === lessons.map((l) => l.id)) return;
    setBusyChapter(chapter.id);
    try {
      await reorderLessons(ids);
      await refreshLessons();
      invalidate('lessons');
    } catch (error) {
      toast({ title: 'Không đổi được thứ tự bài học', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    } finally {
      setBusyChapter(null);
    }
  };

  const confirmDeleteChapter = async () => {
    if (!chapterDeleting) return;
    try {
      await deleteChapter(chapterDeleting.id);
      toast({ title: 'Đã xoá chương', description: chapterDeleting.title, variant: 'success' });
      invalidate('chapters', 'lessons', 'quizzes', 'progress', 'activity');
      setChapterDeleting(null);
      await refreshLessons();
    } catch (error) {
      toast({ title: 'Xoá chương thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const confirmDeleteLesson = async () => {
    if (!lessonDeleting) return;
    try {
      await deleteLesson(lessonDeleting.id);
      toast({ title: 'Đã xoá bài học', description: lessonDeleting.title, variant: 'success' });
      invalidate('lessons', 'quizzes', 'progress', 'activity');
      setLessonDeleting(null);
      await refreshLessons();
    } catch (error) {
      toast({ title: 'Xoá bài học thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const duplicate = async (lesson: LessonRow) => {
    try {
      await duplicateLesson(lesson.id);
      toast({ title: 'Đã nhân bản bài học', description: `${lesson.title} (bản sao)`, variant: 'success' });
      invalidate('lessons', 'quizzes', 'questions');
      await refreshLessons();
    } catch (error) {
      toast({ title: 'Nhân bản thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/courses"
        backLabel="Danh sách khoá học"
        title={subject.title}
        description={subject.description}
        action={
          <>
            <Button variant="outline" onClick={() => setSubjectFormOpen(true)}>
              <Settings2 className="size-4" /> Cài đặt khoá học
            </Button>
            <Button onClick={() => setChapterForm({ open: true, existing: null })}>
              <Plus className="size-4" /> Thêm chương
            </Button>
          </>
        }
      />

      {/* Course overview */}
      <Card>
        <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
          {cover ? (
            <img src={cover} alt="" className="h-20 w-full rounded-lg border border-border object-cover sm:w-36" />
          ) : (
            <span className={`flex h-20 w-full items-center justify-center rounded-lg border ${color.soft} sm:w-36`}>
              <Icon className={`size-7 ${color.text}`} />
            </span>
          )}
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="text-2xs">{subject.category}</Badge>
              <Badge variant="secondary" className="text-2xs">{DIFFICULTY_LABELS[subject.difficulty]}</Badge>
              <Badge variant="outline" className="text-2xs">{chapters.length} chương</Badge>
              <Badge variant="outline" className="text-2xs">{totalLessons} bài học</Badge>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Tiến độ học tập</span>
                <span className="tabular-nums">{completedLessons}/{totalLessons} bài hoàn thành · {percent(completedLessons, totalLessons)}%</span>
              </div>
              <Progress value={percent(completedLessons, totalLessons)} indicatorClassName={color.bar} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chapters */}
      {chapters.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Chưa có chương nào"
          description="Thêm chương đầu tiên để bắt đầu xây dựng giáo trình."
          action={
            <Button onClick={() => setChapterForm({ open: true, existing: null })}>
              <Plus className="size-4" /> Thêm chương
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {chapters.map((chapter, chapterIndex) => {
            const stat = statById.get(chapter.id);
            const lessons = lessonsByChapter[chapter.id] ?? [];
            return (
              <Card key={chapter.id}>
                <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-3">
                  <div className="min-w-0">
                    <CardTitle className="flex flex-wrap items-baseline gap-2 text-sm">
                      <GripVertical className="size-3.5 shrink-0 text-muted-foreground/40" aria-hidden />
                      <span className="text-muted-foreground">Chương {chapterIndex + 1}</span>
                      {chapter.title}
                    </CardTitle>
                    {chapter.description && (
                      <p className="mt-1 pl-6 text-xs text-muted-foreground">{chapter.description}</p>
                    )}
                    <p className="mt-1.5 pl-6 text-2xs text-muted-foreground">
                      {lessons.length} bài · {stat?.completed_lesson_count ?? 0} hoàn thành
                      {stat && stat.total_minutes > 0 ? ` · ~${stat.total_minutes} phút` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label="Đưa chương lên" disabled={chapterIndex === 0} onClick={() => void moveChapter(chapter, -1)}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Đưa chương xuống" disabled={chapterIndex === chapters.length - 1} onClick={() => void moveChapter(chapter, 1)}>
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Sửa chương" onClick={() => setChapterForm({ open: true, existing: chapter })}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Tuỳ chọn chương ${chapter.title}`}>
                          <MoreVertical className="size-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setLessonForm({ open: true, chapterId: chapter.id, existing: null })}>
                          <Plus className="size-3.5" /> Thêm bài học
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onClick={() => setChapterDeleting(chapter)}>
                          <Trash2 className="size-3.5" /> Xoá chương
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <Progress value={percent(stat?.completed_lesson_count ?? 0, stat?.lesson_count ?? 0)} className="mb-3 h-1" indicatorClassName={color.bar} />
                  {busyChapter === chapter.id ? (
                    <LoadingState label="Đang cập nhật…" className="py-3" />
                  ) : lessons.length === 0 ? (
                    <div className="flex items-center justify-between rounded-lg border border-dashed border-border px-3.5 py-3">
                      <p className="text-xs text-muted-foreground">Chưa có bài học trong chương này.</p>
                      <Button variant="outline" size="sm" onClick={() => setLessonForm({ open: true, chapterId: chapter.id, existing: null })}>
                        <Plus className="size-3.5" /> Thêm bài học
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {lessons.map((lesson, lessonIndex) => (
                        <li
                          key={lesson.id}
                          className="group flex items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 transition hover:border-border hover:bg-muted/40"
                        >
                          <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                          <Link
                            to={`/lessons/${lesson.id}`}
                            className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary"
                          >
                            {lessonIndex + 1}. {lesson.title}
                          </Link>
                          <Badge variant={lesson.status === 'published' ? 'success' : 'secondary'} className="text-2xs">
                            {lesson.status === 'published' ? 'Đã XB' : 'Nháp'}
                          </Badge>
                          <span className="hidden shrink-0 text-2xs text-muted-foreground sm:block">{lesson.estimated_minutes} phút</span>
                          <Button variant="ghost" size="icon-sm" aria-label="Sửa bài học" onClick={() => navigate(`/lessons/${lesson.id}/edit`)}>
                            <Pencil className="size-3.5" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Tuỳ chọn bài ${lesson.title}`}>
                                <MoreVertical className="size-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => navigate(`/lessons/${lesson.id}`)}>
                                <BookOpen className="size-3.5" /> Mở để học
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => void duplicate(lesson)}>
                                <Copy className="size-3.5" /> Nhân bản
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setLessonForm({ open: true, chapterId: chapter.id, existing: lesson })}>
                                <Pencil className="size-3.5" /> Sửa thông tin
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => void moveLesson(chapter, lesson, -1)} disabled={lessonIndex === 0}>
                                <ArrowUp className="size-3.5" /> Đưa lên
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => void moveLesson(chapter, lesson, 1)} disabled={lessonIndex === lessons.length - 1}>
                                <ArrowDown className="size-3.5" /> Đưa xuống
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem destructive onClick={() => setLessonDeleting(lesson)}>
                                <Trash2 className="size-3.5" /> Xoá bài học
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectFormDialog
        open={subjectFormOpen}
        onOpenChange={setSubjectFormOpen}
        existing={subject}
        onSaved={() => invalidate('subjects')}
      />
      <ChapterFormDialog
        open={chapterForm.open}
        onOpenChange={(open) => setChapterForm((current) => ({ ...current, open }))}
        subjectId={subject.id}
        existing={chapterForm.existing}
        onSaved={() => invalidate('chapters')}
      />
      <LessonFormDialog
        open={lessonForm.open}
        onOpenChange={(open) => setLessonForm((current) => ({ ...current, open }))}
        chapterId={lessonForm.chapterId}
        existing={lessonForm.existing}
        onSaved={() => {
          invalidate('lessons');
          void refreshLessons();
        }}
      />
      <ConfirmDialog
        open={chapterDeleting !== null}
        onOpenChange={(open) => !open && setChapterDeleting(null)}
        title="Xoá chương?"
        description={`"${chapterDeleting?.title ?? ''}" cùng toàn bộ bài học, quiz và tiến độ bên trong sẽ bị xoá vĩnh viễn.`}
        confirmLabel="Xoá chương"
        onConfirm={() => void confirmDeleteChapter()}
      />
      <ConfirmDialog
        open={lessonDeleting !== null}
        onOpenChange={(open) => !open && setLessonDeleting(null)}
        title="Xoá bài học?"
        description={`"${lessonDeleting?.title ?? ''}" cùng nội dung, câu hỏi nhúng và tiến độ sẽ bị xoá vĩnh viễn.`}
        confirmLabel="Xoá bài học"
        onConfirm={() => void confirmDeleteLesson()}
      />
    </div>
  );
}
