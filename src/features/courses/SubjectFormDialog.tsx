import * as React from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadCover, coverUrl, validateCoverFile } from '@/lib/storage/covers';
import { DIFFICULTY_LABELS, SUBJECT_COLORS, SUBJECT_ICONS } from '@/lib/subject-appearance';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/AuthContext';
import { createSubject, updateSubject } from './api';
import type { SubjectRow } from '@/types/database';

export interface SubjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing course to edit, or null to create. */
  existing?: SubjectRow | null;
  onSaved?: (saved: SubjectRow) => void;
}

interface FormState {
  title: string;
  description: string;
  category: string;
  difficulty: SubjectRow['difficulty'];
  color: string;
  icon: string;
}

function stateFrom(existing: SubjectRow | null): FormState {
  return {
    title: existing?.title ?? '',
    description: existing?.description ?? '',
    category: existing?.category ?? 'General',
    difficulty: existing?.difficulty ?? 'beginner',
    color: existing?.color ?? 'indigo',
    icon: existing?.icon ?? 'book-open',
  };
}

/** Create / edit dialog for a course: identity, appearance and cover upload. */
export function SubjectFormDialog({ open, onOpenChange, existing = null, onSaved }: SubjectFormDialogProps) {
  const { user } = useAuth();
  const [state, setState] = React.useState<FormState>(() => stateFrom(existing));
  const [coverPath, setCoverPath] = React.useState<string | null>(existing?.cover_image_path ?? null);
  const [coverPreview, setCoverPreview] = React.useState<string | null>(coverUrl(existing?.cover_image_path));
  const [uploading, setUploading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setState(stateFrom(existing));
      setCoverPath(existing?.cover_image_path ?? null);
      setCoverPreview(coverUrl(existing?.cover_image_path));
      setError(null);
    }
  }, [open, existing]);

  const patch = (partial: Partial<FormState>) => setState((current) => ({ ...current, ...partial }));

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateCoverFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    if (!user) {
      setError('Chưa xác thực được người dùng.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const uploaded = await uploadCover(file, user.id);
      setCoverPath(uploaded.path);
      setCoverPreview(uploaded.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Không tải được ảnh bìa.');
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!state.title.trim()) {
      setError('Tên khoá học không được để trống.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: state.title.trim(),
        description: state.description.trim(),
        category: state.category.trim() || 'General',
        difficulty: state.difficulty,
        color: state.color,
        icon: state.icon,
        ...(coverPath !== null || existing ? { cover_image_path: coverPath } : {}),
      };
      const saved = existing
        ? await updateSubject(existing.id, payload)
        : await createSubject(payload);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Không lưu được khoá học.');
    } finally {
      setSaving(false);
    }
  };

  const SelectedIcon = SUBJECT_ICONS[state.icon] ?? SUBJECT_ICONS['book-open'];
  const selectedColor = SUBJECT_COLORS.find((color) => color.id === state.color) ?? SUBJECT_COLORS[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{existing ? 'Sửa khoá học' : 'Tạo khoá học mới'}</DialogTitle>
          <DialogDescription>
            Khoá học là "môn học" lớn nhất — bên trong là các chương và bài học.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="subject-title">Tên khoá học *</Label>
            <Input
              id="subject-title"
              value={state.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Ví dụ: Python for Data Science"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="subject-description">Mô tả</Label>
            <Textarea
              id="subject-description"
              value={state.description}
              onChange={(event) => patch({ description: event.target.value })}
              rows={3}
              placeholder="Khoá học này sẽ dạy những gì?"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="subject-category">Danh mục</Label>
              <Input
                id="subject-category"
                value={state.category}
                onChange={(event) => patch({ category: event.target.value })}
                placeholder="Data Science"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="subject-difficulty">Độ khó</Label>
              <Select
                id="subject-difficulty"
                value={state.difficulty}
                onChange={(event) => patch({ difficulty: event.target.value as SubjectRow['difficulty'] })}
              >
                {(Object.keys(DIFFICULTY_LABELS) as SubjectRow['difficulty'][]).map((level) => (
                  <option key={level} value={level}>
                    {DIFFICULTY_LABELS[level]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Màu nhận diện</Label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  aria-label={color.label}
                  onClick={() => patch({ color: color.id })}
                  className={cn(
                    'size-7 rounded-full transition',
                    color.dot,
                    state.color === color.id ? 'ring-2 ring-offset-2 ring-offset-background ' + color.ring : 'opacity-70 hover:opacity-100',
                  )}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Biểu tượng</Label>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {Object.entries(SUBJECT_ICONS).map(([id, Icon]) => (
                <button
                  key={id}
                  type="button"
                  aria-label={id}
                  onClick={() => patch({ icon: id })}
                  className={cn(
                    'flex items-center justify-center rounded-md border p-2 transition',
                    state.icon === id
                      ? cn('border-transparent', selectedColor.soft, selectedColor.text)
                      : 'border-border text-muted-foreground hover:bg-secondary',
                  )}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Ảnh bìa (tuỳ chọn, tối đa 5 MB)</Label>
            <div className="flex items-center gap-3">
              {coverPreview ? (
                <img src={coverPreview} alt="Ảnh bìa khoá học" className="h-16 w-28 rounded-md border border-border object-cover" />
              ) : (
                <div className={cn('flex h-16 w-28 items-center justify-center rounded-md border border-dashed border-border', selectedColor.soft)}>
                  <SelectedIcon className={cn('size-6', selectedColor.text)} />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition hover:bg-secondary">
                  {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}
                  {uploading ? 'Đang tải lên…' : 'Chọn ảnh'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="hidden"
                    onChange={(event) => void onFile(event.target.files?.[0])}
                  />
                </label>
                {coverPath && (
                  <Button variant="ghost" size="sm" type="button" onClick={() => { setCoverPath(null); setCoverPreview(null); }}>
                    <Trash2 className="size-3.5" /> Bỏ ảnh bìa
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Huỷ
          </Button>
          <Button onClick={() => void submit()} disabled={saving || uploading}>
            {saving ? 'Đang lưu…' : existing ? 'Lưu thay đổi' : 'Tạo khoá học'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
