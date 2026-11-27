import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { deleteBookmark } from '@/features/notes/api';
import { useBookmarks, useAllLessons, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { errorMessage, formatDate } from '@/lib/utils';

export default function BookmarksPage() {
  const navigate = useNavigate();
  const bookmarksQuery = useBookmarks();
  const lessonsQuery = useAllLessons();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const lessonById = React.useMemo(
    () => new Map((lessonsQuery.data ?? []).map((lesson) => [lesson.lesson_id, lesson])),
    [lessonsQuery.data],
  );

  const grouped = React.useMemo(() => {
    const groups = new Map<string, Array<{ id: string; anchor: string; label: string; created_at: string; lessonId: string }>>();
    for (const bookmark of bookmarksQuery.data ?? []) {
      const key = bookmark.lesson_id;
      const list = groups.get(key) ?? [];
      list.push({ id: bookmark.id, anchor: bookmark.anchor, label: bookmark.label, created_at: bookmark.created_at, lessonId: key });
      groups.set(key, list);
    }
    return [...groups.entries()];
  }, [bookmarksQuery.data]);

  const remove = async (id: string) => {
    try {
      await deleteBookmark(id);
      invalidate('bookmarks', 'activity');
      toast({ title: 'Đã xoá đánh dấu', variant: 'success' });
    } catch (error) {
      toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
    }
  };

  if (bookmarksQuery.error) return <ErrorState error={bookmarksQuery.error} onRetry={bookmarksQuery.refetch} />;
  if (bookmarksQuery.isLoading || lessonsQuery.isLoading) return <LoadingState label="Đang tải đánh dấu…" />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bài học đã đánh dấu"
        description="Danh sách bài học bạn đã bấm «Đánh dấu» khi học. Đánh dấu được lưu trong cơ sở dữ liệu và theo bạn trên mọi thiết bị."
      />

      {grouped.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Chưa có bài học nào được đánh dấu"
          description="Khi đọc một bài học, bấm biểu tượng cờ ở thanh công cụ để lưu lại."
          action={<Button onClick={() => navigate('/lessons')}>Duyệt bài học</Button>}
        />
      ) : (
        <div className="space-y-3">
          {grouped.map(([lessonId, items]) => {
            const lesson = lessonById.get(lessonId);
            return (
              <Card key={lessonId}>
                <CardContent className="py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link to={`/lessons/${lessonId}`} className="truncate text-sm font-semibold hover:text-primary">
                        {lesson?.title ?? 'Bài học (đã xoá)'}
                      </Link>
                      <p className="text-2xs text-muted-foreground">
                        {lesson ? `${lesson.subject_title} · ${lesson.chapter_title}` : ''}
                      </p>
                    </div>
                    {lesson && (
                      <Badge variant="outline" className="shrink-0 text-2xs">
                        {lesson.progress_status === 'completed' ? 'Hoàn thành' : lesson.progress_status === 'in_progress' ? 'Đang học' : 'Chưa học'}
                      </Badge>
                    )}
                  </div>
                  {items.some((item) => item.anchor) && (
                    <ul className="mt-2 space-y-1 border-t border-border pt-2">
                      {items.filter((item) => item.anchor).map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                          <Link reloadDocument to={`/lessons/${lessonId}#${item.anchor}`} className="truncate text-primary hover:underline">
                            #{item.anchor}
                          </Link>
                          <span className="flex items-center gap-2">
                            <span className="text-2xs text-muted-foreground">{formatDate(item.created_at)}</span>
                            <Button variant="ghost" size="icon-sm" aria-label="Xoá đánh dấu" onClick={() => void remove(item.id)}>
                              <Trash2 className="size-3" />
                            </Button>
                          </span>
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
    </div>
  );
}
