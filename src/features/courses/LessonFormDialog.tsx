import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createLesson, updateLesson } from '@/features/lessons/api';
import { readingTimeFromMarkdown } from '@/lib/utils';
import type { LessonRow } from '@/types/database';

export interface LessonFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Target chapter when creating; existing lesson when editing. */
  chapterId?: string;
  existing?: LessonRow | null;
  onSaved?: (saved: LessonRow) => void;
}

interface FormState {
  title: string;
  description: string;
  estimated_minutes: string;
  status: LessonRow['status'];
}

/** Create / rename a lesson (content is edited in the full editor). */
export function LessonFormDialog({ open, onOpenChange, chapterId, existing = null, onSaved }: LessonFormDialogProps) {
  const [state, setState] = React.useState<FormState>({ title: '', description: '', estimated_minutes: '10', status: 'draft' });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setState({
        title: existing?.title ?? '',
        description: existing?.description ?? '',
        estimated_minutes: String(existing?.estimated_minutes ?? 10),
        status: existing?.status ?? 'draft',
      });
      setError(null);
    }
  }, [open, existing]);

  const submit = async () => {
    if (!state.title.trim()) {
      setError('Tên bài học không được để trống.');
      return;
    }
    const minutes = Number.parseInt(state.estimated_minutes, 10);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) {
      setError('Thời gian đọc ước tính phải nằm trong khoảng 1–600 phút.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const saved = existing
        ? await updateLesson(existing.id, {
            title: state.title.trim(),
            description: state.description.trim(),
            estimated_minutes: minutes,
            status: state.status,
          })
        : await createLesson({
            chapter_id: chapterId ?? '',
            title: state.title.trim(),
            description: state.description.trim(),
            estimated_minutes: minutes,
            status: state.status,
            content_markdown: '',
            summary_markdown: '',
            objectives: [],
            key_concepts: [],
          });
      onSaved?.(saved);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Không lưu được bài học.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{existing ? 'Thông tin bài học' : 'Thêm bài học mới'}</DialogTitle>
          <DialogDescription>
            Bài học được viết chi tiết trong trình soạn thảo Markdown sau khi tạo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {error && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="lesson-title">Tên bài học *</Label>
            <Input
              id="lesson-title"
              value={state.title}
              onChange={(event) => setState((current) => ({ ...current, title: event.target.value }))}
              placeholder="Ví dụ: Vectorization"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lesson-description">Mô tả ngắn</Label>
            <Textarea
              id="lesson-description"
              value={state.description}
              onChange={(event) => setState((current) => ({ ...current, description: event.target.value }))}
              rows={2}
              placeholder="Bài học này dạy gì?"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lesson-minutes">Thời gian đọc (phút)</Label>
              <Input
                id="lesson-minutes"
                type="number"
                min={1}
                max={600}
                value={state.estimated_minutes}
                onChange={(event) => setState((current) => ({ ...current, estimated_minutes: event.target.value }))}
              />
              <p className="field-hint">Gợi ý: khoảng 180 từ/phút — trình soạn thảo có nút tính tự động.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lesson-status">Trạng thái</Label>
              <Select
                id="lesson-status"
                value={state.status}
                onChange={(event) => setState((current) => ({ ...current, status: event.target.value as LessonRow['status'] }))}
              >
                <option value="draft">Bản nháp</option>
                <option value="published">Đã xuất bản</option>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Huỷ</Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? 'Đang lưu…' : existing ? 'Lưu thay đổi' : 'Tạo bài học'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Auto reading time helper exposed for the editor page. */
export { readingTimeFromMarkdown };
