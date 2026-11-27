import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Play, ShieldAlert, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { startReviewAttempt, type MistakeEntry } from '@/features/quizzes/attempts';
import { useMistakes, useSubjects, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { QUESTION_TYPE_LABELS } from '@/lib/subject-appearance';
import { errorMessage, relativeTime } from '@/lib/utils';

/** Review Mistakes: every question ever answered incorrectly, retryable. */
export default function ReviewMistakesPage() {
  const navigate = useNavigate();
  const mistakesQuery = useMistakes();
  const subjectsQuery = useSubjects();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const [subjectFilter, setSubjectFilter] = React.useState('all');
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [starting, setStarting] = React.useState(false);

  const mistakes = (mistakesQuery.data ?? []).filter((entry) =>
    subjectFilter === 'all' ? true : entry.answer.question_snapshot.subject_id === subjectFilter,
  );

  React.useEffect(() => {
    setSelected(new Set(mistakes.map((entry) => entry.answer.source_question_id)));
  }, [mistakesQuery.data, subjectFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const startReview = async () => {
    const chosen = mistakes.filter((entry) => selected.has(entry.answer.source_question_id));
    if (chosen.length === 0) {
      toast({ title: 'Hãy chọn ít nhất một câu để ôn tập.', variant: 'warning' });
      return;
    }
    setStarting(true);
    try {
      const attempt = await startReviewAttempt(chosen);
      invalidate('attempts');
      navigate(`/run/${attempt.id}`, { state: { kind: 'review' } });
    } catch (error) {
      toast({ title: 'Không tạo được phiên ôn tập', description: errorMessage(error), variant: 'error' });
      setStarting(false);
    }
  };

  if (mistakesQuery.error) return <ErrorState error={mistakesQuery.error} onRetry={mistakesQuery.refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ôn lại câu sai"
        description="Tất cả câu hỏi bạn từng trả lời sai (mới nhất lên đầu). Tạo phiên ôn tập sẽ KHÔNG ghi đè lịch sử cũ — nó tạo một lượt làm bài mới dạng 'review'."
        action={
          <Button onClick={() => void startReview()} disabled={starting || selected.size === 0}>
            <Play className="size-4" /> {starting ? 'Đang tạo phiên…' : `Ôn ${selected.size} câu đã chọn`}
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
            className="h-9 rounded-md border border-input bg-surface px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Lọc theo khoá học"
          >
            <option value="all">Tất cả khoá học</option>
            {(subjectsQuery.data ?? []).map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.title}</option>
            ))}
          </select>
          <button
            type="button"
            className="text-xs font-medium text-primary hover:underline"
            onClick={() => setSelected(new Set(mistakes.map((entry) => entry.answer.source_question_id)))}
          >
            Chọn tất cả
          </button>
          <button type="button" className="text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => setSelected(new Set())}>
            Bỏ chọn hết
          </button>
        </div>
      </PageHeader>

      {mistakesQuery.isLoading ? (
        <LoadingState label="Đang tải các câu sai…" />
      ) : mistakes.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="Không có câu sai nào cần ôn"
          description="Tuyệt vời — bạn chưa trả lời sai câu nào (hoặc chưa làm bài nào). Các câu trả lời sai sẽ xuất hiện ở đây để bạn luyện lại."
        />
      ) : (
        <div className="space-y-3">
          {mistakes.map((entry: MistakeEntry) => {
            const snapshot = entry.answer.question_snapshot;
            const id = entry.answer.source_question_id;
            const isSelected = selected.has(id);
            return (
              <Card key={id} className={isSelected ? 'border-primary/50' : ''}>
                <CardContent className="py-4">
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(event) => {
                        setSelected((current) => {
                          const next = new Set(current);
                          if (event.target.checked) next.add(id);
                          else next.delete(id);
                          return next;
                        });
                      }}
                      className="mt-1 size-4 accent-primary"
                      aria-label="Chọn câu này để ôn tập"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="text-2xs">{QUESTION_TYPE_LABELS[snapshot.type] ?? snapshot.type}</Badge>
                        {entry.attempt && (
                          <span className="text-2xs text-muted-foreground">
                            từ «{entry.attempt.quiz_title}» · {relativeTime(entry.answer.answered_at)}
                          </span>
                        )}
                        <span className={`flex items-center gap-1 text-2xs ${entry.answer.is_correct ? 'text-success' : 'text-destructive'}`}>
                          <XCircle className="size-3" /> đã trả lời sai
                        </span>
                      </div>
                      <MarkdownContent className="mini-prose" markdown={snapshot.prompt_markdown} />
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Đáp án đúng:</span>{' '}
                        {snapshot.type === 'short'
                          ? (snapshot.answer_key.accepted ?? []).join(' · ')
                          : snapshot.options.filter((option) => option.is_correct).map((option) => option.label_markdown).join(' · ')}
                      </p>
                      {snapshot.explanation_markdown.trim() && (
                        <details className="rounded-md border border-border bg-muted/40 px-3 py-2">
                          <summary className="cursor-pointer text-xs font-medium">Xem giải thích</summary>
                          <MarkdownContent className="mini-prose mt-2" markdown={snapshot.explanation_markdown} />
                        </details>
                      )}
                    </div>
                  </label>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-2xs text-muted-foreground">
        <CheckCircle2 className="size-3.5 text-success" />
        Sau khi làm phiên ôn tập, các câu trả lời đúng sẽ tự động rời khỏi danh sách này.
      </p>
    </div>
  );
}
