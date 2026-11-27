import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createChapter, updateChapter } from './api';
import type { ChapterRow } from '@/types/database';

export interface ChapterFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectId: string;
  existing?: ChapterRow | null;
  onSaved?: (saved: ChapterRow) => void;
}

/** Create / rename a chapter and edit its description. */
export function ChapterFormDialog({ open, onOpenChange, subjectId, existing = null, onSaved }: ChapterFormDialogProps) {
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTitle(existing?.title ?? '');
      setDescription(existing?.description ?? '');
      setError(null);
    }
  }, [open, existing]);

  const submit = async () => {
    if (!title.trim()) {
      setError('Tên chương không được để trống.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = existing
        ? await updateChapter(existing.id, { title: title.trim(), description: description.trim() })
        : await createChapter({ subject_id: subjectId, title: title.trim(), description: description.trim() });
      onSaved?.(saved);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Không lưu được chương.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existing ? 'Sửa chương' : 'Thêm chương mới'}</DialogTitle>
          <DialogDescription>Mỗi chương là một phần lớn của khoá học, chứa nhiều bài học.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="chapter-title">Tên chương *</Label>
            <Input
              id="chapter-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Chapter 5: NumPy"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="chapter-description">Mô tả ngắn</Label>
            <Textarea
              id="chapter-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              placeholder="Chương này bao phủ những nội dung gì?"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Huỷ</Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? 'Đang lưu…' : existing ? 'Lưu thay đổi' : 'Thêm chương'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
