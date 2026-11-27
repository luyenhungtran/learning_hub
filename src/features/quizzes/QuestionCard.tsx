import * as React from 'react';
import { AlertCircle, CheckCircle2, Flag, Lightbulb, RotateCcw, Send, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { QUESTION_DIFFICULTY_LABELS } from '@/lib/subject-appearance';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import {
  correctAnswerText,
  gradeAnswer,
  isAnswered,
  questionToGradable,
  toggleOption,
} from './grading';
import type { AnswerResponse, QuestionDifficulty, QuestionType, ShortAnswerKey } from '@/types/database';

/**
 * Unified presentation shape for a question — a live row or a frozen attempt
 * snapshot both map onto it, so the same card renders practice, exam and
 * history-review contexts.
 */
export interface QuestionView {
  id: string;
  type: QuestionType;
  prompt_markdown: string;
  explanation_markdown: string;
  difficulty: QuestionDifficulty;
  tags: string[];
  answer_key: ShortAnswerKey;
  options: Array<{ id: string; label_markdown: string; is_correct?: boolean | null }>;
}

export interface QuestionCardProps {
  question: QuestionView;
  /** practice = grade instantly and persist; exam = controlled by the runner. */
  mode: 'practice' | 'exam' | 'readonly';
  /** practice: latest saved answer for this question, if any. */
  previousResponse?: AnswerResponse | null;
  /** practice: whether the previous answer was correct. */
  previousCorrect?: boolean | null;
  /** exam: controlled response + flag + submit handler. */
  response?: AnswerResponse;
  flagged?: boolean;
  onFlagToggle?: (flagged: boolean) => void;
  onResponseChange?: (response: AnswerResponse) => void;
  onSubmit?: (response: AnswerResponse) => void;
  /** practice: persists the answer. Return value is ignored. */
  onPersistAnswer?: (response: AnswerResponse) => Promise<void> | void;
  index?: number;
  className?: string;
}

function OptionRow({
  selected,
  correct,
  revealed,
  disabled,
  multi,
  onToggle,
  children,
}: {
  selected: boolean;
  correct?: boolean | null;
  revealed: boolean;
  disabled?: boolean;
  multi: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const resultState = revealed
    ? correct === true
      ? 'correct'
      : correct === false && selected
        ? 'wrong'
        : ''
    : '';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors',
        'border-border bg-card hover:border-primary/40 hover:bg-accent/40',
        selected && 'border-primary bg-accent',
        resultState === 'correct' && 'border-success bg-success/10 hover:border-success hover:bg-success/10',
        resultState === 'wrong' && 'border-destructive bg-destructive/10 hover:border-destructive hover:bg-destructive/10',
        disabled && 'cursor-default',
        disabled && !resultState && 'hover:border-border hover:bg-card',
      )}
      aria-pressed={selected}
    >
      <span
        className={cn(
          'mt-0.5 flex size-[18px] shrink-0 items-center justify-center border text-2xs font-semibold',
          multi ? 'rounded-sm' : 'rounded-full',
          selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-transparent',
          resultState === 'correct' && 'border-success bg-success text-success-foreground',
          resultState === 'wrong' && 'border-destructive bg-destructive text-destructive-foreground',
        )}
      >
        {resultState === 'correct' ? '✓' : resultState === 'wrong' ? '✕' : multi ? '' : '●'}
      </span>
      <span className="min-w-0 flex-1 [&_.mini-prose]:text-sm">{children}</span>
    </button>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: QuestionDifficulty }) {
  const tone =
    difficulty === 'easy' ? 'success' : difficulty === 'hard' ? 'destructive' : 'secondary';
  return (
    <Badge variant={tone as 'success' | 'destructive' | 'secondary'} className="text-2xs">
      {QUESTION_DIFFICULTY_LABELS[difficulty] ?? difficulty}
    </Badge>
  );
}

function ShortAnswerInput({
  value,
  disabled,
  onChange,
  revealed,
  correct,
}: {
  value: string;
  disabled?: boolean;
  onChange?: (value: string) => void;
  revealed: boolean;
  correct?: boolean | null;
}) {
  return (
    <Input
      value={value}
      disabled={disabled}
      onChange={(event) => onChange?.(event.target.value)}
      placeholder="Nhập câu trả lời…"
      className={cn(
        'max-w-md',
        revealed && correct === true && 'border-success focus-visible:ring-success',
        revealed && correct === false && 'border-destructive focus-visible:ring-destructive',
      )}
    />
  );
}

/**
 * The interactive question card used inside lessons (practice), quiz runners
 * (exam) and attempt reviews (readonly). One visual language everywhere.
 */
export function QuestionCard({
  question,
  mode,
  previousResponse = null,
  previousCorrect = null,
  response,
  flagged = false,
  onFlagToggle,
  onResponseChange,
  onSubmit,
  onPersistAnswer,
  index,
  className,
}: QuestionCardProps) {
  /** Live rows carry is_correct; snapshot options do too — exam mode hides it. */
  const gradedOptions = question.options as Array<{ id: string; label_markdown: string; is_correct: boolean }>;

  const [draft, setDraft] = React.useState<AnswerResponse>(() => {
    if (response) return response;
    if (previousResponse && isAnswered(previousResponse)) return previousResponse;
    return question.type === 'short' ? { text: '' } : { option_ids: [] };
  });
  const [savedResult, setSavedResult] = React.useState<{ correct: boolean } | null>(
    previousResponse && isAnswered(previousResponse)
      ? { correct: previousCorrect ?? gradeAnswer(questionToGradable(question, gradedOptions), previousResponse) }
      : null,
  );
  const [retrying, setRetrying] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (mode === 'exam' && response) setDraft(response);
  }, [mode, response]);

  const revealed = mode === 'readonly' || (mode === 'practice' && savedResult !== null && !retrying);
  const examMode = mode === 'exam';
  const disabled = examMode ? false : revealed;

  const current: AnswerResponse = examMode ? (response ?? draft) : draft;

  const setResponse = (next: AnswerResponse) => {
    setDraft(next);
    onResponseChange?.(next);
  };

  const showResult = mode === 'practice' && savedResult !== null && !retrying;

  const submit = async () => {
    if (!isAnswered(current)) {
      setError('Bạn chưa chọn câu trả lời.');
      return;
    }
    setError(null);
    if (mode === 'practice') {
      setSubmitting(true);
      try {
        await onPersistAnswer?.(current);
        const correct = gradeAnswer(questionToGradable(question, gradedOptions), current);
        setSavedResult({ correct });
        setRetrying(false);
      } catch (persistError) {
        setError(persistError instanceof Error ? persistError.message : 'Không lưu được câu trả lời.');
      } finally {
        setSubmitting(false);
      }
    } else if (mode === 'exam') {
      onSubmit?.(current);
    }
  };

  const startRetry = () => {
    setDraft(question.type === 'short' ? { text: '' } : { option_ids: [] });
    setRetrying(true);
    setError(null);
  };

  const selectedIds = 'option_ids' in current ? current.option_ids : [];

  return (
    <section
      className={cn(
        'surface-card overflow-hidden rounded-xl',
        showResult && (savedResult?.correct ? 'border-success/50' : 'border-destructive/50'),
        className,
      )}
      data-question-id={question.id}
    >
      <header className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          {index !== undefined ? `Câu ${index}` : 'Câu hỏi'}
        </span>
        <DifficultyBadge difficulty={question.difficulty} />
        {question.tags.slice(0, 3).map((tag) => (
          <Badge key={tag} variant="outline" className="text-2xs">
            {tag}
          </Badge>
        ))}
        {examMode && onFlagToggle && (
          <button
            type="button"
            onClick={() => onFlagToggle(!flagged)}
            className={cn(
              'ml-auto flex items-center gap-1.5 rounded-md border px-2 py-1 text-2xs transition-colors',
              flagged
                ? 'border-warning bg-warning/10 text-warning'
                : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            <Flag className={cn('size-3', flagged && 'fill-warning')} />
            {flagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
          </button>
        )}
        {showResult && (
          <span
            className={cn(
              'ml-auto flex items-center gap-1.5 text-xs font-medium',
              savedResult?.correct ? 'text-success' : 'text-destructive',
            )}
          >
            {savedResult?.correct ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
            {savedResult?.correct ? 'Chính xác' : 'Chưa đúng'}
          </span>
        )}
        {mode === 'readonly' && previousCorrect !== null && (
          <span
            className={cn(
              'ml-auto flex items-center gap-1.5 text-xs font-medium',
              previousCorrect ? 'text-success' : 'text-destructive',
            )}
          >
            {previousCorrect ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
            {previousCorrect ? 'Trả lời đúng' : 'Trả lời sai'}
          </span>
        )}
      </header>

      <div className="space-y-4 px-4 py-4">
        <MarkdownContent className="mini-prose" markdown={question.prompt_markdown} />

        {(question.type === 'single' || question.type === 'multiple' || question.type === 'boolean') && (
          <div className={cn('grid gap-2', question.type === 'boolean' && 'grid-cols-2')}>
            {question.options.map((option) => {
              const selected = selectedIds.includes(option.id);
              const optionCorrect = revealed ? option.is_correct ?? false : null;
              return (
                <OptionRow
                  key={option.id}
                  multi={question.type === 'multiple'}
                  selected={selected}
                  correct={optionCorrect}
                  revealed={revealed}
                  disabled={disabled}
                  onToggle={() => {
                    if (disabled) return;
                    setResponse(toggleOption(current, option.id, question.type));
                  }}
                >
                  <MarkdownContent className="mini-prose" markdown={option.label_markdown} />
                </OptionRow>
              );
            })}
          </div>
        )}

        {question.type === 'short' && (
          <div className="space-y-2">
            <ShortAnswerInput
              value={'text' in current ? current.text : ''}
              disabled={disabled}
              revealed={revealed}
              correct={savedResult?.correct ?? (mode === 'readonly' ? previousCorrect : null)}
              onChange={(value) => setResponse({ text: value })}
            />
            {revealed && (
              <p className="text-xs text-muted-foreground">
                Đáp án được chấp nhận:{' '}
                <span className="font-medium text-foreground">
                  {(question.answer_key.accepted ?? []).join(' · ')}
                </span>
              </p>
            )}
          </div>
        )}

        {error && (
          <p className="flex items-center gap-1.5 text-xs text-destructive">
            <AlertCircle className="size-3.5" /> {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'practice' && savedResult === null && (
            <Button size="sm" onClick={() => void submit()} disabled={submitting || !isAnswered(current)}>
              <Send className="size-3.5" />
              {submitting ? 'Đang kiểm tra…' : 'Kiểm tra đáp án'}
            </Button>
          )}
          {mode === 'practice' && savedResult !== null && (
            <Button size="sm" variant="outline" onClick={startRetry} disabled={retrying}>
              <RotateCcw className="size-3.5" />
              {retrying ? 'Đang làm lại…' : 'Làm lại câu này'}
            </Button>
          )}
          {mode === 'exam' && (
            <Button size="sm" onClick={() => void submit()} disabled={!isAnswered(current)}>
              <Send className="size-3.5" /> Lưu câu trả lời
            </Button>
          )}
          {retrying && (
            <Button size="sm" onClick={() => void submit()} disabled={submitting || !isAnswered(current)}>
              <Send className="size-3.5" />
              {submitting ? 'Đang kiểm tra…' : 'Kiểm tra đáp án'}
            </Button>
          )}
        </div>

        {revealed && (
          <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3.5">
            {question.type !== 'short' && (
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Đáp án đúng:</span>{' '}
                <MarkdownContent className="inline" markdown={correctAnswerText({ ...question, options: gradedOptions })} />
              </div>
            )}
            {question.explanation_markdown.trim() && (
              <div className="rounded-md border border-primary/25 bg-primary/5 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-accent-foreground">
                  <Lightbulb className="size-3.5" /> Giải thích
                </p>
                <MarkdownContent className="mini-prose" markdown={question.explanation_markdown} />
              </div>
            )}
            {mode === 'readonly' && (
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Bạn đã chọn:</span>{' '}
                {'option_ids' in (previousResponse ?? {})
                  ? (previousResponse as { option_ids: string[] }).option_ids
                      .map((id) => question.options.find((o) => o.id === id)?.label_markdown ?? '—')
                      .join(' · ') || '(bỏ trống)'
                  : 'text' in (previousResponse ?? {})
                    ? (previousResponse as { text: string }).text || '(bỏ trống)'
                    : '(bỏ trống)'}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
