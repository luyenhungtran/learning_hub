import * as React from 'react';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QUESTION_DIFFICULTY_LABELS, QUESTION_TYPE_LABELS } from '@/lib/subject-appearance';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { createQuestion, updateQuestion, validateQuestionDraft, type QuestionDraft, type QuestionWithOptions } from './api';
import type { QuestionType } from '@/types/database';

export interface QuestionEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scope: { quiz_id: string; subject_id: string; chapter_id?: string | null; lesson_id?: string | null };
  /** Existing question to edit, or null to create. */
  existing?: QuestionWithOptions | null;
  /** Called after a successful save with the saved question. */
  onSaved?: (saved: QuestionWithOptions) => void;
}

interface EditorState {
  type: QuestionType;
  prompt: string;
  explanation: string;
  difficulty: QuestionDraft['difficulty'];
  tags: string;
  accepted: string;
  options: Array<{ id?: string; label: string; correct: boolean }>;
}

function draftFrom(existing: QuestionWithOptions | null): EditorState {
  if (!existing) {
    return {
      type: 'single',
      prompt: '',
      explanation: '',
      difficulty: 'medium',
      tags: '',
      accepted: '',
      options: [
        { label: '', correct: true },
        { label: '', correct: false },
      ],
    };
  }
  return {
    type: existing.question.type,
    prompt: existing.question.prompt_markdown,
    explanation: existing.question.explanation_markdown,
    difficulty: existing.question.difficulty,
    tags: existing.question.tags.join(', '),
    accepted: (existing.question.answer_key.accepted ?? []).join('\n'),
    options: existing.options.map((option) => ({
      id: option.id,
      label: option.label_markdown,
      correct: option.is_correct,
    })),
  };
}

function stateToDraft(state: EditorState): QuestionDraft {
  const isShort = state.type === 'short';
  return {
    type: state.type,
    prompt_markdown: state.prompt,
    explanation_markdown: state.explanation,
    difficulty: state.difficulty,
    tags: state.tags.split(',').map((t) => t.trim()).filter(Boolean),
    answer_key: isShort ? { accepted: state.accepted.split('\n').map((a) => a.trim()).filter(Boolean), case_sensitive: false } : {},
    options: isShort
      ? []
      : state.options.map((option) => ({ id: option.id, label_markdown: option.label, is_correct: option.correct })),
  };
}

const TYPE_HINTS: Record<QuestionType, string> = {
  single: 'Người học chọn đúng một phương án.',
  multiple: 'Người học chọn nhiều phương án; chấm đúng khi khớp trọn bộ đáp án đúng.',
  boolean: 'Câu hỏi Đúng/Sai với đúng 2 phương án.',
  short: 'Chấm bằng so khớp chuỗi (không phân biệt hoa thường) hoặc so sánh số.',
};

/**
 * Authoring dialog for all question types. Used by the quiz editor and the
 * inline-question manager of the lesson editor.
 */
export function QuestionEditorDialog({ open, onOpenChange, scope, existing = null, onSaved }: QuestionEditorDialogProps) {
  const [state, setState] = React.useState<EditorState>(() => draftFrom(existing));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [previewPrompt, setPreviewPrompt] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setState(draftFrom(existing));
      setErrors({});
      setPreviewPrompt(false);
    }
  }, [open, existing]);

  const patch = (partial: Partial<EditorState>) => setState((current) => ({ ...current, ...partial }));

  const isShort = state.type === 'short';

  const setType = (type: QuestionType) => {
    if (type === 'boolean' && !isShort) {
      patch({
        type,
        options: [
          { id: undefined, label: 'Đúng', correct: true },
          { id: undefined, label: 'Sai', correct: false },
        ],
      });
      return;
    }
    if (type === 'short' && !isShort) {
      patch({ type });
      return;
    }
    if (state.type === 'short' && type !== 'short') {
      patch({ type, options: [{ label: '', correct: true }, { label: '', correct: false }] });
      return;
    }
    if ((state.type === 'boolean' || type === 'single') && state.options.length === 2) {
      patch({ type, options: state.options.map((o) => (type === 'single' ? { ...o, id: undefined } : o)) });
      return;
    }
    patch({ type });
  };

  const submit = async () => {
    const draft = stateToDraft(state);
    const validation = validateQuestionDraft(draft);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    setSaving(true);
    try {
      const saved = existing?.question.id
        ? await updateQuestion(existing.question.id, draft)
        : await createQuestion(scope, draft);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'Không lưu được câu hỏi.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{existing ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</DialogTitle>
          <DialogDescription>Câu hỏi hỗ trợ công thức LaTeX ($…$) và mã `inline code`.</DialogDescription>
        </DialogHeader>

        {errors.form && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errors.form}
          </p>
        )}

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="question-type">Loại câu hỏi</Label>
              <Select id="question-type" value={state.type} onChange={(event) => setType(event.target.value as QuestionType)}>
                {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((type) => (
                  <option key={type} value={type}>
                    {QUESTION_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
              <p className="field-hint">{TYPE_HINTS[state.type]}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="question-difficulty">Độ khó</Label>
              <Select
                id="question-difficulty"
                value={state.difficulty}
                onChange={(event) => patch({ difficulty: event.target.value as QuestionDraft['difficulty'] })}
              >
                {(Object.keys(QUESTION_DIFFICULTY_LABELS) as QuestionDraft['difficulty'][]).map((level) => (
                  <option key={level} value={level}>
                    {QUESTION_DIFFICULTY_LABELS[level]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="question-prompt">Nội dung câu hỏi</Label>
              <Button variant="ghost" size="sm" type="button" onClick={() => setPreviewPrompt((v) => !v)}>
                {previewPrompt ? 'Sửa' : 'Xem trước'}
              </Button>
            </div>
            {previewPrompt ? (
              <div className="rounded-md border border-border bg-muted/30 p-3">
                {state.prompt.trim() ? (
                  <MarkdownContent className="mini-prose" markdown={state.prompt} />
                ) : (
                  <p className="text-xs text-muted-foreground">(trống)</p>
                )}
              </div>
            ) : (
              <Textarea
                id="question-prompt"
                value={state.prompt}
                onChange={(event) => patch({ prompt: event.target.value })}
                rows={3}
                placeholder="Ví dụ: Hàm nào tính **trung bình** của mảng $a$?"
              />
            )}
            {errors.prompt && <p className="text-xs text-destructive">{errors.prompt}</p>}
          </div>

          {!isShort ? (
            <div className="space-y-2">
              <Label>Phương án trả lời</Label>
              {state.options.map((option, index) => (
                <div key={option.id ?? `new-${index}`} className="flex items-center gap-2">
                  <GripVertical className="size-3.5 shrink-0 text-muted-foreground/50" aria-hidden />
                  <input
                    type={state.type === 'multiple' ? 'checkbox' : 'radio'}
                    name="question-correct"
                    checked={option.correct}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setState((current) => ({
                        ...current,
                        options: current.options.map((o, i) =>
                          state.type === 'single' || state.type === 'boolean'
                            ? { ...o, correct: i === index && checked }
                            : i === index
                              ? { ...o, correct: checked }
                              : o,
                        ),
                      }));
                    }}
                    aria-label={`Đáp án đúng cho phương án ${index + 1}`}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <Input
                    value={option.label}
                    onChange={(event) =>
                      patch({ options: state.options.map((o, i) => (i === index ? { ...o, label: event.target.value } : o)) })
                    }
                    placeholder={`Phương án ${String.fromCharCode(65 + index)} — hỗ trợ \`code\` và $công\\ th\\acute{u}c$`}
                    className="flex-1"
                  />
                  {state.options.length > 2 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label="Xoá phương án"
                      onClick={() => patch({ options: state.options.filter((_, i) => i !== index) })}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))}
              <div className="flex items-center justify-between">
                <p className="field-hint">Tích vào ô tròn/cạnh nhãn để đánh dấu đáp án đúng.</p>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => patch({ options: [...state.options, { label: '', correct: false }] })}
                >
                  <Plus className="size-3.5" /> Thêm phương án
                </Button>
              </div>
              {errors.options && <p className="text-xs text-destructive">{errors.options}</p>}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="question-accepted">Các đáp án được chấp nhận (mỗi dòng một đáp án)</Label>
              <Textarea
                id="question-accepted"
                value={state.accepted}
                onChange={(event) => patch({ accepted: event.target.value })}
                rows={3}
                placeholder={'ddof\nddof=1'}
              />
              <p className="field-hint">So khớp không phân biệt hoa thường; chữ số sẽ được so sánh theo giá trị (7 = 7.0).</p>
              {errors.answer && <p className="text-xs text-destructive">{errors.answer}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="question-explanation">Giải thích (hiển thị sau khi trả lời)</Label>
            <Textarea
              id="question-explanation"
              value={state.explanation}
              onChange={(event) => patch({ explanation: event.target.value })}
              rows={3}
              placeholder="Vì sao đáp án đúng là như vậy, lỗi thường gặp…"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="question-tags">Thẻ chủ đề (phân tách bằng dấu phẩy)</Label>
            <Input
              id="question-tags"
              value={state.tags}
              onChange={(event) => patch({ tags: event.target.value })}
              placeholder="numpy, statistics"
            />
            {state.tags.trim() && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {state.tags.split(',').map((tag) => tag.trim()).filter(Boolean).map((tag) => (
                  <Badge key={tag} variant="outline" className="text-2xs">{tag}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Huỷ
          </Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving ? 'Đang lưu…' : existing ? 'Lưu thay đổi' : 'Thêm câu hỏi'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
