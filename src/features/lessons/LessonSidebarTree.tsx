import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Circle, CircleDot, FileText } from 'lucide-react';
import { cn, formatMinutes, percent } from '@/lib/utils';
import { subjectColor, subjectIcon } from '@/lib/subject-appearance';
import type { ChapterRow, LessonIndexRow, SubjectRow } from '@/types/database';

const STATUS_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  not_started: Circle,
  in_progress: CircleDot,
  completed: CheckCircle2,
};
const STATUS_CLASS: Record<string, string> = {
  not_started: 'text-muted-foreground/50',
  in_progress: 'text-warning',
  completed: 'text-success',
};

/**
 * Course outline tree for the lesson reading page: chapters collapse/expand,
 * per-lesson completion dots, current lesson highlighted.
 */
export function LessonSidebarTree({
  subject,
  chapters,
  lessons,
  currentLessonId,
}: {
  subject: SubjectRow;
  chapters: ChapterRow[];
  lessons: LessonIndexRow[];
  currentLessonId: string;
}) {
  const { lessonId } = useParams<{ lessonId: string }>();
  const currentLesson = lessons.find((lesson) => lesson.lesson_id === currentLessonId);
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const chapter of chapters) {
      const chapterLessons = lessons.filter((lesson) => lesson.chapter_id === chapter.id);
      const containsCurrent = chapterLessons.some((lesson) => lesson.lesson_id === currentLessonId);
      if (!containsCurrent) initial.add(chapter.id);
    }
    return initial;
  });

  // Auto-expand when navigating to a lesson in a different chapter.
  React.useEffect(() => {
    if (!currentLesson) return;
    setCollapsed((current) => {
      if (!current.has(currentLesson.chapter_id)) return current;
      const next = new Set(current);
      next.delete(currentLesson.chapter_id);
      return next;
    });
  }, [currentLesson?.chapter_id, currentLesson]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (chapterId: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  };

  const color = subjectColor(subject.color);
  const Icon = subjectIcon(subject.icon);

  return (
    <div className="flex h-full flex-col">
      <Link to={`/courses/${subject.id}`} className="flex items-center gap-2.5 border-b border-border px-3.5 py-3 transition hover:bg-secondary/60">
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${color.soft} ${color.text}`}>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{subject.title}</span>
          <span className="block text-2xs text-muted-foreground">
            {chapters.length} chương · {percent(lessons.filter((l) => l.progress_status === 'completed').length, lessons.length)}% hoàn thành
          </span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-2 py-2" aria-label="Mục lục khoá học">
        {chapters.map((chapter, index) => {
          const chapterLessons = lessons.filter((lesson) => lesson.chapter_id === chapter.id);
          const isCollapsed = collapsed.has(chapter.id);
          const completedCount = chapterLessons.filter((lesson) => lesson.progress_status === 'completed').length;
          return (
            <div key={chapter.id} className="mb-1">
              <button
                type="button"
                onClick={() => toggle(chapter.id)}
                aria-expanded={!isCollapsed}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs font-medium transition hover:bg-secondary"
              >
                <ChevronRight className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', !isCollapsed && 'rotate-90')} />
                <span className="min-w-0 flex-1 truncate">
                  <span className="text-muted-foreground">C{index + 1}.</span> {chapter.title}
                </span>
                <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">
                  {completedCount}/{chapterLessons.length}
                </span>
              </button>
              {!isCollapsed && (
                <ul className="mb-1 space-y-0.5 pl-4">
                  {chapterLessons.length === 0 && (
                    <li className="px-2 py-1.5 text-2xs italic text-muted-foreground">Chưa có bài học</li>
                  )}
                  {chapterLessons.map((lesson) => {
                    const StatusIcon = STATUS_ICON[lesson.progress_status] ?? Circle;
                    const isCurrent = lesson.lesson_id === lessonId;
                    return (
                      <li key={lesson.lesson_id}>
                        <Link
                          to={`/lessons/${lesson.lesson_id}`}
                          className={cn(
                            'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition',
                            isCurrent ? 'bg-accent font-medium text-accent-foreground' : 'text-foreground/80 hover:bg-secondary/70',
                          )}
                          aria-current={isCurrent ? 'page' : undefined}
                        >
                          <StatusIcon className={cn('size-3 shrink-0', STATUS_CLASS[lesson.progress_status])} />
                          <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                          {lesson.status === 'draft' && (
                            <span title="Bản nháp" className="shrink-0 rounded bg-warning/15 px-1 text-2xs text-warning">nháp</span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {chapters.length === 0 && (
          <p className="px-3 py-6 text-center text-2xs text-muted-foreground">Khoá học chưa có chương nào.</p>
        )}
      </nav>

      <div className="border-t border-border px-3.5 py-2.5 text-2xs text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <FileText className="size-3" />
          {currentLesson ? `Bài ${lessons.findIndex((l) => l.lesson_id === currentLessonId) + 1}/${lessons.length}` : '—'}
          {currentLesson ? ` · ${formatMinutes(currentLesson.estimated_minutes)}` : ''}
        </p>
      </div>
    </div>
  );
}
