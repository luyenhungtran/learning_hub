import * as React from 'react';
import { NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Textarea } from '@/components/ui/input';
import { LoadingState } from '@/components/ui/states';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { createNote, deleteNote, updateNote, type NoteTarget } from '@/features/notes/api';
import { useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { formatDateTime } from '@/lib/utils';
import type { PersonalNoteRow } from '@/types/database';

/**
 * Inline personal-notes editor for one attach target (course / chapter /
 * lesson / question). Notes persist in PostgreSQL like every other record.
 */
export function NotesPanel({
  target,
  notes,
  loading,
  title = 'Ghi chú cá nhân',
  compact = false,
}: {
  target: NoteTarget;
  notes: PersonalNoteRow[];
  loading?: boolean;
  title?: string;
  compact?: boolean;
}) {
  const invalidate = useTableInvalidator();
  const { toast } = useToast();
  const [creating, setCreating] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [deleting, setDeleting] = React.useState<PersonalNoteRow | null>(null);

  const create = async () => {
    if (!draft.trim()) return;
    setBusy(true);
    try {
      await createNote(target, draft.trim());
      setDraft('');
      setCreating(false);
      invalidate('notes', 'activity');
      toast({ title: 'Đã lưu ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Lưu ghi chú thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const save = async (id: string) => {
    if (!editDraft.trim()) return;
    setBusy(true);
    try {
      await updateNote(id, editDraft.trim());
      setEditingId(null);
      invalidate('notes');
      toast({ title: 'Đã cập nhật ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Cập nhật thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteNote(deleting.id);
      setDeleting(null);
      invalidate('notes');
      toast({ title: 'Đã xoá ghi chú', variant: 'success' });
    } catch (error) {
      toast({ title: 'Xoá thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={compact ? '' : 'surface-card rounded-lg p-4'}>
      <div className="mb-2.5 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <NotebookPen className="size-3.5" /> {title}
        </p>
        {!creating && (
          <Button variant="ghost" size="sm" onClick={() => { setCreating(true); setDraft(''); }}>
            <Plus className="size-3.5" /> Thêm
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingState label="Đang tải ghi chú…" className="py-3" />
      ) : (
        <div className="space-y-2.5">
          {notes.length === 0 && !creating && (
            <p className="text-xs text-muted-foreground">Chưa có ghi chú nào ở đây.</p>
          )}

          {creating && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-2.5">
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={3}
                placeholder="Ghi chú bằng Markdown… ($công thức$, `code`)"
                autoFocus
              />
              <div className="flex justify-end gap-1.5">
                <Button variant="ghost" size="sm" onClick={() => setCreating(false)} disabled={busy}>Huỷ</Button>
                <Button size="sm" onClick={() => void create()} disabled={busy || !draft.trim()}>Lưu ghi chú</Button>
              </div>
            </div>
          )}

          {notes.map((note) => (
            <div key={note.id} className="rounded-lg border border-border bg-card p-2.5">
              {editingId === note.id ? (
                <div className="space-y-2">
                  <Textarea value={editDraft} onChange={(event) => setEditDraft(event.target.value)} rows={3} autoFocus />
                  <div className="flex justify-end gap-1.5">
                    <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} disabled={busy}>Huỷ</Button>
                    <Button size="sm" onClick={() => void save(note.id)} disabled={busy || !editDraft.trim()}>Lưu</Button>
                  </div>
                </div>
              ) : (
                <>
                  <MarkdownContent className="mini-prose" markdown={note.content_markdown} />
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-2xs text-muted-foreground">{formatDateTime(note.updated_at)}</span>
                    <span className="flex gap-0.5">
                      <Button variant="ghost" size="icon-sm" aria-label="Sửa ghi chú" onClick={() => { setEditingId(note.id); setEditDraft(note.content_markdown); }}>
                        <Pencil className="size-3" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Xoá ghi chú" onClick={() => setDeleting(note)}>
                        <Trash2 className="size-3" />
                      </Button>
                    </span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá ghi chú?"
        description="Ghi chú sẽ bị xoá vĩnh viễn khỏi cơ sở dữ liệu."
        confirmLabel="Xoá ghi chú"
        loading={busy}
        onConfirm={() => void remove()}
      />
    </section>
  );
}
