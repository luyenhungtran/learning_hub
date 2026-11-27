import * as React from 'react';
import { Link } from 'react-router-dom';
import { NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { createNote, deleteNote, updateNote } from '@/features/notes/api';
import { useAllLessons, useAllNotes, useSubjects, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { errorMessage, formatDateTime } from '@/lib/utils';

/** All personal notes across the workspace, attachable to any lesson. */
export default function NotesPage() {
  const notesQuery = useAllNotes();
  const lessonsQuery = useAllLessons();
  const subjectsQuery = useSubjects();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const [filter, setFilter] = React.useState('all');
  const [creating, setCreating] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [targetLesson, setTargetLesson] = React.useState('');
  const [editing, setEditing] = React.useState<{ id: string; content: string } | null>(null);
  const [deleting, setDeleting] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const lessonById = React.useMemo(
    () => new Map((lessonsQuery.data ?? []).map((lesson) => [lesson.lesson_id, lesson])),
    [lessonsQuery.data],
  );
  const subjectById = React.useMemo(
    () => new Map((subjectsQuery.data ?? []).map((subject) => [subject.id, subject])),
    [subjectsQuery.data],
  );

  const notes = (notesQuery.data ?? []).filter((note) =>
    filter === 'all' ? true : note.subject_id === filter,
  );

  const create = async () => {
    if (!draft.trim() || !targetLesson) return;
    const lesson = lessonById.get(targetLesson);
    if (!lesson) return;
    setBusy(true);
    try {
      await createNote({ lesson_id: lesson.lesson_id, subject_id: lesson.subject_id, chapter_id: lesson.chapter_id }, draft.trim());
      setCreating(false);
      setDraft('');
      setTargetLesson('');
      invalidate('notes', 'activity');
      toast({ title: 'Đã thêm ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Lưu thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async () => {
    if (!editing?.content.trim()) return;
    setBusy(true);
    try {
      await updateNote(editing.id, editing.content.trim());
      setEditing(null);
      invalidate('notes');
      toast({ title: 'Đã cập nhật ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Cập nhật thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteNote(deleting);
      setDeleting(null);
      invalidate('notes');
      toast({ title: 'Đã xoá ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (notesQuery.error) return <ErrorState error={notesQuery.error} onRetry={notesQuery.refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ghi chú cá nhân"
        description="Ghi chú gắn với từng bài học — viết bằng Markdown, có hỗ trợ công thức LaTeX và code."
        action={
          <Button onClick={() => { setCreating(true); setDraft(''); setTargetLesson(''); }}>
            <Plus className="size-4" /> Thêm ghi chú
          </Button>
        }
      >
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="h-9 rounded-md border border-input bg-surface px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Lọc ghi chú theo khoá học"
          >
            <option value="all">Tất cả khoá học</option>
            {(subjectsQuery.data ?? []).map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.title}</option>
            ))}
          </select>
          <span className="ml-auto text-xs text-muted-foreground">{notes.length} ghi chú</span>
        </div>
      </PageHeader>

      {notesQuery.isLoading || lessonsQuery.isLoading ? (
        <LoadingState label="Đang tải ghi chú…" />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="Chưa có ghi chú nào"
          description="Thêm ghi chú cho một bài học bất kỳ, hoặc viết ghi chú ngay trong trang đọc bài học."
          action={<Button onClick={() => setCreating(true)}><Plus className="size-4" /> Thêm ghi chú</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {notes.map((note) => {
            const lesson = note.lesson_id ? lessonById.get(note.lesson_id) : undefined;
            return (
              <Card key={note.id}>
                <CardContent className="space-y-2 py-3.5">
                  {lesson ? (
                    <Link to={`/lessons/${lesson.lesson_id}`} className="block">
                      <p className="truncate text-xs font-semibold text-primary hover:underline">{lesson.title}</p>
                      <p className="truncate text-2xs text-muted-foreground">
                        {subjectById.get(lesson.subject_id)?.title ?? ''} · {lesson.chapter_title}
                      </p>
                    </Link>
                  ) : (
                    <Badge variant="outline" className="text-2xs">Ghi chú tự do</Badge>
                  )}
                  <MarkdownContent className="mini-prose" markdown={note.content_markdown} />
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="text-2xs text-muted-foreground">Cập nhật {formatDateTime(note.updated_at)}</span>
                    <span className="flex gap-0.5">
                      <Button variant="ghost" size="icon-sm" aria-label="Sửa ghi chú" onClick={() => setEditing({ id: note.id, content: note.content_markdown })}>
                        <Pencil className="size-3" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Xoá ghi chú" className="text-destructive hover:text-destructive" onClick={() => setDeleting(note.id)}>
                        <Trash2 className="size-3" />
                      </Button>
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Thêm ghi chú</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="note-target">Gắn với bài học</Label>
              <Select id="note-target" value={targetLesson} onChange={(event) => setTargetLesson(event.target.value)}>
                <option value="">— Chọn bài học —</option>
                {(lessonsQuery.data ?? []).map((lesson) => (
                  <option key={lesson.lesson_id} value={lesson.lesson_id}>
                    {lesson.subject_title} · {lesson.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-content">Nội dung (Markdown)</Label>
              <Textarea id="note-content" value={draft} onChange={(event) => setDraft(event.target.value)} rows={5} placeholder="Những điểm cần nhớ…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)} disabled={busy}>Huỷ</Button>
            <Button onClick={() => void create()} disabled={busy || !draft.trim() || !targetLesson}>Lưu ghi chú</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Sửa ghi chú</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editing?.content ?? ''}
            onChange={(event) => setEditing((current) => (current ? { ...current, content: event.target.value } : current))}
            rows={6}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={busy}>Huỷ</Button>
            <Button onClick={() => void saveEdit()} disabled={busy}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá ghi chú?"
        description="Ghi chú sẽ bị xoá vĩnh viễn."
        confirmLabel="Xoá ghi chú"
        loading={busy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
