import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Lightbulb,
  ListTree,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { QuestionCard, type QuestionView } from '@/features/quizzes/QuestionCard';
import { LessonSidebarTree } from '@/features/lessons/LessonSidebarTree';
import { NotesPanel } from '@/features/notes/NotesPanel';
import { getChapterSubjectId } from '@/features/lessons/lesson-page-data';
import { addReadTime, setLessonStatus, touchLesson } from '@/features/progress/api';
import { recordInlineAnswer } from '@/features/quizzes/attempts';
import type { QuestionWithOptions } from '@/features/quizzes/api';
import { toggleBookmark } from '@/features/notes/api';
import { listChapters } from '@/features/courses/api';
import {
  useCourseLessonIndex,
  useInlineAnswers,
  useLesson,
  useLessonBookmarks,
  useLessonInlineQuiz,
  useLessonInlineQuestions,
  useLessonNotes,
  useSubject,
  useTableInvalidator,
} from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { formatMinutes, percent } from '@/lib/utils';
import { subjectColor } from '@/lib/subject-appearance';
import type { AnswerResponse, AttemptAnswerRow } from '@/types/database';

const READ_TICK_SECONDS = 30;
const COURSE_SIDEBAR_KEY = 'learnhub:lesson-course-sidebar-collapsed';
const TOC_KEY = 'learnhub:lesson-toc-collapsed';

function readCollapsedFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeCollapsedFlag(key: string, collapsed: boolean): void {
  try {
    window.localStorage.setItem(key, collapsed ? '1' : '0');
  } catch {
    // Storage is optional; the in-memory state still works.
  }
}

/** Mirrors the slug algorithm of the markdown renderer so TOC anchors match. */
function slugifyToc(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80) || 'section'
  );
}

interface TocEntry {
  depth: number;
  text: string;
  id: string;
}

function tocFromMarkdown(markdown: string): TocEntry[] {
  const entries: TocEntry[] = [];
  const seen = new Map<string, number>();
  let inCodeFence = false;
  for (const line of markdown.split('\n')) {
    if (line.trimStart().startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const match = /^(#{2,3})\s+(.+)$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/[*_`$]/g, '').trim();
    if (!text) continue;
    const base = slugifyToc(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    entries.push({ depth: match[1].length, text, id: count === 0 ? base : `${base}-${count}` });
  }
  return entries;
}

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const lessonQuery = useLesson(lessonId);
  const lesson = lessonQuery.data;
  const chapterId = lesson?.chapter_id ?? null;

  const [courseSidebarOpen, setCourseSidebarOpen] = React.useState(
    () => !readCollapsedFlag(COURSE_SIDEBAR_KEY),
  );
  const [tocOpen, setTocOpen] = React.useState(() => !readCollapsedFlag(TOC_KEY));

  const toggleCourseSidebar = React.useCallback(() => {
    setCourseSidebarOpen((previous) => {
      const next = !previous;
      writeCollapsedFlag(COURSE_SIDEBAR_KEY, !next);
      return next;
    });
  }, []);

  const toggleToc = React.useCallback(() => {
    setTocOpen((previous) => {
      const next = !previous;
      writeCollapsedFlag(TOC_KEY, !next);
      return next;
    });
  }, []);

  const [subjectId, setSubjectId] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!chapterId) return;
    let alive = true;
    void getChapterSubjectId(chapterId).then((id) => {
      if (alive) setSubjectId(id);
    });
    return () => {
      alive = false;
    };
  }, [chapterId]);

  const indexQuery = useCourseLessonIndex(subjectId ?? undefined);
  const subjectQuery = useSubject(subjectId ?? undefined);
  const [chapters, setChapters] = React.useState<Awaited<ReturnType<typeof listChapters>>>([]);
  React.useEffect(() => {
    if (!subjectId) return;
    let alive = true;
    void listChapters(subjectId).then((rows) => {
      if (alive) setChapters(rows);
    });
    return () => {
      alive = false;
    };
  }, [subjectId]);

  const inlineQuizQuery = useLessonInlineQuiz(lessonId);
  const questionsQuery = useLessonInlineQuestions(lessonId, inlineQuizQuery.data?.id);
  const inlineAnswersQuery = useInlineAnswers(inlineQuizQuery.data?.id);
  const notesQuery = useLessonNotes(lessonId);
  const bookmarksQuery = useLessonBookmarks(lessonId);

  const lessonOpenedRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!lesson || !subjectId) return;
    if (lessonOpenedRef.current === lesson.id) return;
    lessonOpenedRef.current = lesson.id;
    void touchLesson({ lessonId: lesson.id, subjectId, title: lesson.title }).then(() => {
      invalidate('progress', 'activity');
    });
  }, [lesson, subjectId, invalidate]);

  React.useEffect(() => {
    if (!lessonId) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void addReadTime(lessonId, READ_TICK_SECONDS);
      }
    }, READ_TICK_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [lessonId]);

  const items = React.useMemo(() => questionsQuery.data ?? [], [questionsQuery.data]);
  const itemsByKey = React.useMemo(() => {
    const map = new Map<string, QuestionWithOptions>();
    for (const item of items) {
      if (item.question.embed_key) map.set(item.question.embed_key, item);
    }
    return map;
  }, [items]);

  if (lessonQuery.error) return <ErrorState error={lessonQuery.error} onRetry={lessonQuery.refetch} />;
  if (lessonQuery.isLoading) return <LoadingState label="Đang tải bài học…" />;
  if (!lesson) {
    return (
      <ErrorState
        error={new Error('Không tìm thấy bài học. Có thể bài học đã bị xoá.')}
        onRetry={() => navigate('/lessons')}
      />
    );
  }

  const lessons = indexQuery.data ?? [];
  const currentIndex = lessons.findIndex((row) => row.lesson_id === lesson.id);
  const previous = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const toc = tocFromMarkdown(lesson.content_markdown);

  const answersByQuestion = inlineAnswersQuery.data ?? new Map<string, AttemptAnswerRow>();
  const bookmarked = (bookmarksQuery.data ?? []).some((bookmark) => bookmark.anchor === '');
  const status = lessons.find((row) => row.lesson_id === lesson.id)?.progress_status ?? 'not_started';
  const color = subjectColor(subjectQuery.data?.color);

  const questionViewOf = (item: (typeof items)[number]): QuestionView => ({
    id: item.question.id,
    type: item.question.type,
    prompt_markdown: item.question.prompt_markdown,
    explanation_markdown: item.question.explanation_markdown,
    difficulty: item.question.difficulty,
    tags: item.question.tags,
    answer_key: item.question.answer_key ?? {},
    options: item.options.map((option) => ({
      id: option.id,
      label_markdown: option.label_markdown,
      is_correct: option.is_correct,
    })),
  });

  const renderQuestion = (embedKey: string) => {
    const item = itemsByKey.get(embedKey);
    if (!item) {
      return (
        <div className="rounded-lg border border-dashed border-warning/50 bg-warning/5 px-3.5 py-2.5 text-xs text-muted-foreground">
          Câu hỏi với key <code className="font-mono">{embedKey}</code> chưa tồn tại — thêm nó trong trình soạn thảo bài học.
        </div>
      );
    }
    const previous = answersByQuestion.get(item.question.id) ?? null;
    return (
      <QuestionCard
        question={questionViewOf(item)}
        mode="practice"
        previousResponse={previous?.response ?? null}
        previousCorrect={previous ? previous.is_correct : null}
        onPersistAnswer={async (response: AnswerResponse) => {
          if (!inlineQuizQuery.data) return;
          await recordInlineAnswer({ quiz: inlineQuizQuery.data, items, item, response });
          invalidate('attempts', 'activity');
        }}
      />
    );
  };

  const toggleComplete = async () => {
    if (!subjectId) return;
    try {
      const nextStatus = status === 'completed' ? 'in_progress' : 'completed';
      await setLessonStatus({ lessonId: lesson.id, subjectId, title: lesson.title, status: nextStatus });
      invalidate('progress', 'activity');
      toast({
        title: nextStatus === 'completed' ? 'Đã đánh dấu hoàn thành 🎉' : 'Đã chuyển về đang học',
        description: lesson.title,
        variant: 'success',
      });
    } catch (error) {
      toast({ title: 'Cập nhật tiến độ thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const toggleBookmarkNow = async () => {
    try {
      const created = await toggleBookmark({ lessonId: lesson.id, label: lesson.title, subjectId: subjectId ?? undefined });
      invalidate('bookmarks', 'activity');
      toast({ title: created ? 'Đã đánh dấu bài học' : 'Đã bỏ đánh dấu', variant: 'success' });
    } catch (error) {
      toast({ title: 'Thao tác thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  };

  const completedCount = lessons.filter((row) => row.progress_status === 'completed').length;

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      {/* Left: course tree (desktop, collapsible) */}
      {courseSidebarOpen && (
        <aside className="hidden w-[240px] shrink-0 border-r border-border bg-sidebar/50 lg:block">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
            {subjectQuery.data ? (
              <LessonSidebarTree
                subject={subjectQuery.data}
                chapters={chapters}
                lessons={lessons}
                currentLessonId={lesson.id}
              />
            ) : (
              <LoadingState label="Đang tải mục lục…" />
            )}
          </div>
        </aside>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex">
          <div className="min-w-0 flex-1 px-4 py-5 sm:px-6 xl:px-8">
            {/* Breadcrumb + actions */}
            <div className="flex flex-wrap items-center gap-2 pb-3 text-xs text-muted-foreground">
              <Button
                variant="ghost"
                size="icon-sm"
                className="hidden lg:inline-flex"
                onClick={toggleCourseSidebar}
                aria-label={courseSidebarOpen ? 'Thu gọn mục lục khoá học' : 'Mở mục lục khoá học'}
                title={courseSidebarOpen ? 'Thu gọn mục lục khoá học' : 'Mở mục lục khoá học'}
              >
                {courseSidebarOpen ? <PanelLeftClose className="size-3.5" /> : <PanelLeftOpen className="size-3.5" />}
              </Button>

              <Link to={subjectId ? `/courses/${subjectId}` : '/courses'} className="font-medium hover:text-foreground">
                {subjectQuery.data?.title ?? 'Khoá học'}
              </Link>
              <span aria-hidden>/</span>
              <span className="truncate">{lessons.find((row) => row.lesson_id === lesson.id)?.chapter_title ?? ''}</span>
              <span aria-hidden>/</span>
              <span className="truncate font-medium text-foreground">Bài {currentIndex + 1}</span>

              <span className="ml-auto flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="hidden xl:inline-flex"
                  aria-label={tocOpen ? 'Thu gọn mục lục nội dung' : 'Mở mục lục nội dung'}
                  title={tocOpen ? 'Thu gọn mục lục nội dung' : 'Mở mục lục nội dung'}
                  onClick={toggleToc}
                >
                  {tocOpen ? <PanelRightClose className="size-3.5" /> : <PanelRightOpen className="size-3.5" />}
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label="Sửa bài học" onClick={() => navigate(`/lessons/${lesson.id}/edit`)}>
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={bookmarked ? 'Bỏ đánh dấu' : 'Đánh dấu bài học'}
                  onClick={() => void toggleBookmarkNow()}
                >
                  {bookmarked ? <BookmarkCheck className="size-4 text-primary" /> : <Bookmark className="size-4" />}
                </Button>
              </span>
            </div>

            <article className="surface-card rounded-xl px-5 py-6 sm:px-8 sm:py-8">
              <header className="mb-6">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <Badge variant={lesson.status === 'published' ? 'success' : 'warning'} className="text-2xs">
                    {lesson.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                  </Badge>
                  <Badge variant="outline" className="text-2xs">
                    <Clock className="size-3" /> {formatMinutes(lesson.estimated_minutes)}
                  </Badge>
                  {status !== 'not_started' && (
                    <Badge variant={status === 'completed' ? 'success' : 'outline'} className="text-2xs">
                      <CircleDot className="size-3" />
                      {status === 'completed' ? 'Đã hoàn thành' : 'Đang học'}
                    </Badge>
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-[1.7rem]">{lesson.title}</h1>
                {lesson.description && (
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{lesson.description}</p>
                )}
              </header>

              {lesson.objectives.length > 0 && (
                <Card className="mb-7 border-primary/30 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Target className="size-4 text-primary" /> Mục tiêu học tập
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-1.5 text-sm">
                      {lesson.objectives.map((objective, index) => (
                        <li key={index} className="flex gap-2">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary/70" />
                          <span>{objective}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              <MarkdownContent markdown={lesson.content_markdown} renderQuestion={renderQuestion} />

              {lesson.summary_markdown.trim() && (
                <Card className="mt-8 border-success/30 bg-success/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Lightbulb className="size-4 text-success" /> Tóm tắt bài học
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <MarkdownContent className="mini-prose" markdown={lesson.summary_markdown} />
                  </CardContent>
                </Card>
              )}

              <div className="mt-8 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button variant={status === 'completed' ? 'outline' : 'default'} onClick={() => void toggleComplete()}>
                    <CheckCircle2 className="size-4" />
                    {status === 'completed' ? 'Học lại (bỏ hoàn thành)' : 'Đánh dấu hoàn thành'}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Tiến độ khoá học:{' '}
                    <span className="font-medium text-foreground">{percent(completedCount, lessons.length)}%</span>{' '}
                    ({completedCount}/{lessons.length} bài)
                  </p>
                </div>
              </div>
            </article>

            <nav className="my-6 grid gap-3 sm:grid-cols-2" aria-label="Điều hướng bài học">
              {previous ? (
                <Link
                  to={`/lessons/${previous.lesson_id}`}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition hover:border-primary/40"
                >
                  <ChevronLeft className="size-4 shrink-0 text-muted-foreground transition group-hover:-translate-x-0.5" />
                  <span className="min-w-0">
                    <span className="block text-2xs text-muted-foreground">Bài trước</span>
                    <span className="block truncate text-sm font-medium">{previous.title}</span>
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  to={`/lessons/${next.lesson_id}`}
                  className="group flex items-center justify-end gap-3 rounded-lg border border-border bg-card px-4 py-3 text-right transition hover:border-primary/40"
                >
                  <span className="min-w-0">
                    <span className="block text-2xs text-muted-foreground">Bài tiếp theo</span>
                    <span className="block truncate text-sm font-medium">{next.title}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              ) : (
                <span className="flex items-center justify-end text-xs text-muted-foreground">
                  {lessons.length > 0 ? 'Bạn đang ở bài cuối cùng 🎓' : ''}
                </span>
              )}
            </nav>

            <div className="mb-8 xl:hidden">
              <NotesPanel
                target={{ lesson_id: lesson.id, subject_id: subjectId, chapter_id: lesson.chapter_id }}
                notes={notesQuery.data ?? []}
                loading={notesQuery.isLoading}
              />
            </div>
          </div>

          {/* Right sidebar: TOC, key concepts, notes (collapsible) */}
          {tocOpen && (
            <aside className="hidden w-[248px] shrink-0 border-l border-border xl:block">
              <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] space-y-4 overflow-y-auto p-4">
                {toc.length > 0 && (
                  <section className="surface-card rounded-lg p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <ListTree className="size-3.5" /> Nội dung
                    </p>
                    <ul className="space-y-1">
                      {toc.map((entry, index) => (
                        <li key={`${entry.id}-${index}`}>
                          <a
                            href={`#${entry.id}`}
                            className={`block truncate rounded px-2 py-1 text-xs transition hover:bg-secondary hover:text-foreground ${entry.depth === 3 ? 'pl-5 text-muted-foreground' : 'font-medium'}`}
                          >
                            {entry.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {lesson.key_concepts.length > 0 && (
                  <section className="surface-card rounded-lg p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Khái niệm chính</p>
                    <div className="flex flex-wrap gap-1.5">
                      {lesson.key_concepts.map((concept, index) => (
                        <Badge key={index} variant="secondary" className={color.text}>
                          {concept}
                        </Badge>
                      ))}
                    </div>
                  </section>
                )}

                <NotesPanel
                  target={{ lesson_id: lesson.id, subject_id: subjectId, chapter_id: lesson.chapter_id }}
                  notes={notesQuery.data ?? []}
                  loading={notesQuery.isLoading}
                />

                <p className="px-1 text-2xs leading-relaxed text-muted-foreground">
                  <RotateCcw className="mr-1 inline size-3" />
                  Trạng thái bài học và thời gian đọc được lưu tự động vào cơ sở dữ liệu.
                </p>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
