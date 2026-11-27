import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Flag, Send, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { QuestionCard, type QuestionView } from './QuestionCard';
import { emptyResponse, isAnswered } from './grading';
import { flagUnanswered, recordAnswer, submitAttempt } from './attempts';
import type { QuestionWithOptions } from './api';
import { useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { formatDuration } from '@/lib/utils';
import type { AnswerResponse, QuizAttemptRow } from '@/types/database';

export interface AttemptRunnerProps {
  /** Attempt row is loaded by the page and passed in. */
  attempt: QuizAttemptRow;
  /** Presentation items (live rows or frozen snapshots) in attempt order. */
  items: QuestionWithOptions[];
  /** Per-question option display order from the attempt snapshot. */
  optionOrder?: Map<string, string[]>;
  /** Remaining seconds, or null when untimed. */
  timeLimitSeconds: number | null;
  /** quiz = real assessment; review = mistake review run. */
  kind: 'quiz' | 'review';
}

function toView(item: QuestionWithOptions): QuestionView {
  return {
    id: item.question.id,
    type: item.question.type,
    prompt_markdown: item.question.prompt_markdown,
    explanation_markdown: item.question.explanation_markdown,
    difficulty: item.question.difficulty,
    tags: item.question.tags,
    answer_key: item.question.answer_key ?? {},
    options: item.options.map((option) => ({
      id: option.id,
      label_markdown: option.label_markdown,
      // Never leak correctness in exam mode.
      is_correct: null,
    })),
  };
}

/**
 * Focused quiz runner: one question at a time, navigator grid, optional timer,
 * per-question flags, resume support and append-only submission.
 */
export function AttemptRunner({ attempt, items, timeLimitSeconds, kind }: AttemptRunnerProps) {
  const navigate = useNavigate();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const [index, setIndex] = React.useState(0);
  const [responses, setResponses] = React.useState<Record<string, AnswerResponse>>({});
  const [flags, setFlags] = React.useState<Record<string, boolean>>({});
  const [persisted, setPersisted] = React.useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = React.useState(false);
  const [submitOpen, setSubmitOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [remaining, setRemaining] = React.useState<number | null>(
    timeLimitSeconds === null ? null : Math.max(0, timeLimitSeconds),
  );
  const submittingRef = React.useRef(false);

  // Hydrate from previously saved answers (resume of an in-progress attempt).
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const saved = await import('./attempts').then((mod) => mod.listAttemptAnswers(attempt.id));
      if (!alive) return;
      const nextResponses: Record<string, AnswerResponse> = {};
      const nextFlags: Record<string, boolean> = {};
      const nextPersisted = new Set<string>();
      for (const answer of saved) {
        if (isAnswered(answer.response)) nextResponses[answer.source_question_id] = answer.response;
        if (answer.is_flagged) nextFlags[answer.source_question_id] = true;
        nextPersisted.add(answer.source_question_id);
      }
      setResponses(nextResponses);
      setFlags(nextFlags);
      setPersisted(nextPersisted);
      setHydrated(true);
    })();
    return () => {
      alive = false;
    };
  }, [attempt.id]);

  const deadline = React.useMemo(() => {
    if (timeLimitSeconds === null) return null;
    return new Date(attempt.started_at).getTime() + timeLimitSeconds * 1000;
  }, [attempt.started_at, timeLimitSeconds]);

  const doSubmit = React.useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const elapsed = Math.max(0, Math.round((Date.now() - new Date(attempt.started_at).getTime()) / 1000));
      for (const item of items) {
        const response = responses[item.question.id];
        if (isAnswered(response) && !persisted.has(item.question.id)) {
          await recordAnswer({ attemptId: attempt.id, item, response });
        } else if (flags[item.question.id]) {
          await flagUnanswered(attempt.id, item, true);
        }
      }
      const submitted = await submitAttempt(attempt, elapsed);
      invalidate('attempts', 'activity', 'progress');
      toast({ title: 'Đã nộp bài', description: `${submitted.correct_count}/${submitted.question_count} câu đúng`, variant: 'success' });
      navigate(`/attempts/${submitted.id}`, { replace: true });
    } catch (error) {
      submittingRef.current = false;
      setSubmitting(false);
      toast({ title: 'Nộp bài thất bại', description: error instanceof Error ? error.message : undefined, variant: 'error' });
    }
  }, [attempt, items, responses, persisted, flags, invalidate, navigate, toast]);

  // Countdown + auto submit when the time limit is reached.
  React.useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const next = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0 && !submittingRef.current) {
        void doSubmit();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, doSubmit]);

  const item = items[index];
  if (!item) {
    return <ErrorState error={new Error('Lượt làm bài không có câu hỏi nào.')} />;
  }

  const response = responses[item.question.id] ?? emptyResponse(item.question.type);
  const answeredCount = items.filter((entry) => isAnswered(responses[entry.question.id])).length;

  const setResponse = (next: AnswerResponse) => {
    setResponses((current) => ({ ...current, [item.question.id]: next }));
  };

  /** Persist the current answer so an abandoned session can be resumed. */
  const persistCurrent = async () => {
    const current = responses[item.question.id];
    if (!isAnswered(current)) return;
    await recordAnswer({ attemptId: attempt.id, item, response: current });
    setPersisted((current) => new Set(current).add(item.question.id));
    invalidate('attempts');
  };

  const toggleFlag = async (flagged: boolean) => {
    setFlags((current) => ({ ...current, [item.question.id]: flagged }));
    try {
      await flagUnanswered(attempt.id, item, flagged);
      invalidate('attempts');
    } catch {
      /* flag is also kept locally; not critical */
    }
  };

  if (!hydrated) return <LoadingState label="Đang khôi phục lượt làm bài…" />;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_15rem]">
      <div className="min-w-0">
        <Card>
          <CardContent className="py-3">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-2xs">
                Câu {index + 1}/{items.length}
              </Badge>
              {kind === 'review' && <Badge variant="warning" className="text-2xs">Phiên ôn tập câu sai</Badge>}
              {remaining !== null && (
                <Badge variant={remaining < 60 ? 'destructive' : 'secondary'} className="text-2xs">
                  <Timer className="size-3" /> Còn {formatDuration(remaining)}
                </Badge>
              )}
              <span className="ml-auto text-2xs text-muted-foreground">
                Đã trả lời {answeredCount}/{items.length}
              </span>
            </div>

            <QuestionCard
              key={item.question.id}
              question={toView(item)}
              mode="exam"
              index={index + 1}
              response={response}
              flagged={Boolean(flags[item.question.id])}
              onFlagToggle={(flagged) => void toggleFlag(flagged)}
              onResponseChange={setResponse}
              onSubmit={() => {
                void persistCurrent().then(() => {
                  if (index < items.length - 1) setIndex(index + 1);
                });
              }}
            />

            <div className="mt-4 flex items-center justify-between gap-2">
              <Button variant="outline" onClick={() => setIndex((current) => Math.max(0, current - 1))} disabled={index === 0}>
                <ArrowLeft className="size-4" /> Câu trước
              </Button>
              <div className="flex gap-2">
                {index < items.length - 1 ? (
                  <Button variant="outline" onClick={() => void persistCurrent().then(() => setIndex(index + 1))}>
                    Câu sau <ArrowRight className="size-4" />
                  </Button>
                ) : null}
                <Button onClick={() => setSubmitOpen(true)}>
                  <Send className="size-4" /> Nộp bài
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigator */}
      <aside className="lg:sticky lg:top-[4.5rem] lg:self-start">
        <Card>
          <CardContent className="py-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Điều hướng</p>
            <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
              {items.map((entry, entryIndex) => {
                const answered = isAnswered(responses[entry.question.id]);
                const flagged = Boolean(flags[entry.question.id]);
                return (
                  <button
                    key={entry.question.id}
                    type="button"
                    onClick={() => setIndex(entryIndex)}
                    aria-label={`Đến câu ${entryIndex + 1}`}
                    className={
                      'relative flex h-8 items-center justify-center rounded-md border text-xs font-medium tabular-nums transition ' +
                      (entryIndex === index
                        ? 'border-primary bg-primary text-primary-foreground'
                        : answered
                          ? 'border-success/50 bg-success/10 text-success hover:bg-success/20'
                          : 'border-border text-muted-foreground hover:bg-secondary')
                    }
                  >
                    {entryIndex + 1}
                    {flagged && (
                      <Flag className="absolute -right-1 -top-1 size-3 fill-warning text-warning" aria-label="Đánh dấu xem lại" />
                    )}
                  </button>
                );
              })}
            </div>
            <ul className="mt-3 space-y-1 text-2xs text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-success/50 bg-success/10" /> Đã trả lời
              </li>
              <li className="flex items-center gap-1.5">
                <Flag className="size-3 fill-warning text-warning" /> Đánh dấu xem lại
              </li>
              <li className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm border border-border bg-transparent" /> Chưa trả lời
              </li>
            </ul>

            <div className="mt-3 rounded-lg bg-muted/60 p-2.5 text-2xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
                Mỗi lượt nộp bài là một bản ghi lịch sử riêng — nộp lại sẽ tạo lượt làm bài mới, không ghi đè kết quả cũ.
              </p>
            </div>
          </CardContent>
        </Card>
      </aside>

      <ConfirmDialog
        open={submitOpen}
        onOpenChange={setSubmitOpen}
        title="Nộp bài?"
        description={`Bạn đã trả lời ${answeredCount}/${items.length} câu. ${answeredCount < items.length ? 'Các câu chưa trả lời sẽ bị tính là sai. ' : ''}Sau khi nộp, kết quả và giải thích sẽ hiển thị ngay.`}
        confirmLabel={submitting ? 'Đang nộp…' : 'Nộp bài'}
        destructive={false}
        loading={submitting}
        onConfirm={() => void doSubmit()}
      />
    </div>
  );
}
