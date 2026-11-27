import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { createQuiz, updateQuiz, DEFAULT_QUIZ_SETTINGS } from '@/features/quizzes/api';
import type { QuizRow, QuizScope, QuizSettings } from '@/types/database';

export interface QuizFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional pre-selected course/chapter (e.g. created from a course page). */
  defaultSubjectId?: string;
  defaultChapterId?: string | null;
  existing?: QuizRow | null;
  subjects: Array<{ id: string; title: string }>;
  chapters: Array<{ id: string; title: string; subject_id: string }>;
  onSaved?: (saved: QuizRow) => void;
}

interface FormState {
  title: string;
  description: string;
  subject_id: string;
  chapter_id: string;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  question_count: string;
  time_limit_minutes: string;
  pass_score: number;
}

function stateFrom(existing: QuizRow | null, defaultSubjectId?: string, defaultChapterId?: string | null): FormState {
  const settings: QuizSettings = existing?.settings ?? {};
  return {
    title: existing?.title ?? '',
    description: existing?.description ?? '',
    subject_id: existing?.subject_id ?? defaultSubjectId ?? '',
    chapter_id: existing?.chapter_id ?? defaultChapterId ?? '',
    shuffle_questions: settings.shuffle_questions ?? DEFAULT_QUIZ_SETTINGS.shuffle_questions,
    shuffle_options: settings.shuffle_options ?? DEFAULT_QUIZ_SETTINGS.shuffle_options,
    question_count: settings.question_count ? String(settings.question_count) : '',
    time_limit_minutes: settings.time_limit_seconds ? String(Math.round(settings.time_limit_seconds / 60)) : '',
    pass_score: settings.pass_score ?? DEFAULT_QUIZ_SETTINGS.pass_score,
  };
}

/** Create / edit a standalone quiz with its execution settings. */
export function QuizFormDialog({ open, onOpenChange, defaultSubjectId, defaultChapterId, existing = null, subjects, chapters, onSaved }: QuizFormDialogProps) {
  const [state, setState] = React.useState<FormState>(() => stateFrom(existing, defaultSubjectId, defaultChapterId));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setState(stateFrom(existing, defaultSubjectId, defaultChapterId));
      setError(null);
    }
  }, [open, existing, defaultSubjectId, defaultChapterId]);

  const patch = (partial: Partial<FormState>) => setState((current) => ({ ...current, ...partial }));

  const submit = async () => {
    if (!state.title.trim()) {
      setError('Tên quiz không được để trống.');
      return;
    }
    if (!state.subject_id) {
      setError('Hãy chọn khoá học cho quiz.');
      return;
    }
    const count = state.question_count.trim() ? Number.parseInt(state.question_count, 10) : null;
    const minutes = state.time_limit_minutes.trim() ? Number.parseInt(state.time_limit_minutes, 10) : null;
    if (count !== null && (count < 1 || count > 200)) {
      setError('Số câu hỏi phải nằm trong khoảng 1–200.');
      return;
    }
    if (minutes !== null && (minutes < 1 || minutes > 300)) {
      setError('Giới hạn thời gian phải nằm trong khoảng 1–300 phút.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const scope: QuizScope = state.chapter_id ? 'chapter' : 'course';
      const settings: QuizSettings = {
        shuffle_questions: state.shuffle_questions,
        shuffle_options: state.shuffle_options,
        question_count: count,
        time_limit_seconds: minutes ? minutes * 60 : null,
        pass_score: state.pass_score,
      };
      const payload = {
        title: state.title.trim(),
        description: state.description.trim(),
        subject_id: state.subject_id,
        chapter_id: state.chapter_id || null,
        lesson_id: null,
        scope,
        kind: 'quiz' as const,
        settings,
      };
      const saved = existing ? await updateQuiz(existing.id, payload) : await createQuiz(payload);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Không lưu được quiz.');
    } finally {
      setSaving(false);
    }
  };

  const chapterOptions = chapters.filter((chapter) => !state.subject_id || chapter.subject_id === state.subject_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{existing ? 'Cài đặt quiz' : 'Tạo quiz mới'}</DialogTitle>
          <DialogDescription>
            Quiz gắn với một khoá học, hoặc thu hẹp phạm vi xuống một chương. Câu hỏi được thêm ở bước sau.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quiz-title">Tên quiz *</Label>
            <Input
              id="quiz-title"
              value={state.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Ví dụ: Kiểm tra giữa kỳ — NumPy"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quiz-description">Mô tả</Label>
            <Textarea
              id="quiz-description"
              value={state.description}
              onChange={(event) => patch({ description: event.target.value })}
              rows={2}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="quiz-subject">Khoá học *</Label>
              <Select id="quiz-subject" value={state.subject_id} onChange={(event) => patch({ subject_id: event.target.value, chapter_id: '' })}>
                <option value="">— Chọn khoá học —</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{subject.title}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiz-chapter">Chương (tuỳ chọn)</Label>
              <Select id="quiz-chapter" value={state.chapter_id} onChange={(event) => patch({ chapter_id: event.target.value })}>
                <option value="">Toàn khoá học</option>
                {chapterOptions.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>{chapter.title}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiz-count">Số câu hỏi lấy từ ngân hàng (trống = tất cả)</Label>
              <Input
                id="quiz-count"
                type="number"
                min={1}
                max={200}
                value={state.question_count}
                onChange={(event) => patch({ question_count: event.target.value })}
                placeholder="Tất cả"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiz-time">Giới hạn thời gian (phút, trống = không giới hạn)</Label>
              <Input
                id="quiz-time"
                type="number"
                min={1}
                max={300}
                value={state.time_limit_minutes}
                onChange={(event) => patch({ time_limit_minutes: event.target.value })}
                placeholder="Không giới hạn"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quiz-pass">Điểm đạt (%)</Label>
              <Input
                id="quiz-pass"
                type="number"
                min={0}
                max={100}
                value={state.pass_score}
                onChange={(event) => patch({ pass_score: Number(event.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Tráo câu hỏi khi bắt đầu lượt làm bài</span>
              <Switch checked={state.shuffle_questions} onCheckedChange={(checked) => patch({ shuffle_questions: checked })} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Tráo thứ tự phương án trả lời</span>
              <Switch checked={state.shuffle_options} onCheckedChange={(checked) => patch({ shuffle_options: checked })} />
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Huỷ</Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? 'Đang lưu…' : existing ? 'Lưu thay đổi' : 'Tạo quiz'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
