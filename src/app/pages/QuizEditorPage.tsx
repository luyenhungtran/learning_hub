import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ListChecks, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { QuestionEditorDialog } from '@/features/quizzes/QuestionEditorDialog';
import { QuizFormDialog } from '@/features/quizzes/QuizFormDialog';
import { deleteQuestion, quizSettings, reorderQuestions, type QuestionWithOptions } from '@/features/quizzes/api';
import { useChapters, useQuiz, useQuizQuestions, useSubjects, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { QUESTION_TYPE_LABELS } from '@/lib/subject-appearance';
import { errorMessage } from '@/lib/utils';

export default function QuizEditorPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const quizQuery = useQuiz(quizId);
  const questionsQuery = useQuizQuestions(quizId);
  const subjectsQuery = useSubjects();
  const chaptersQuery = useChapters(quizQuery.data?.subject_id);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<QuestionWithOptions | null>(null);
  const [deleting, setDeleting] = React.useState<QuestionWithOptions | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [items, setItems] = React.useState<QuestionWithOptions[] | null>(null);

  React.useEffect(() => {
    setItems(questionsQuery.data ?? null);
  }, [questionsQuery.data]);

  const quiz = quizQuery.data;
  if (quizQuery.error) return <ErrorState error={quizQuery.error} onRetry={quizQuery.refetch} />;
  if (quizQuery.isLoading || !quiz) return <LoadingState label="Đang tải quiz…" />;
  if (!quiz || quiz.kind !== 'quiz') {
    return (
      <EmptyState
        icon={ListChecks}
        title="Không tìm thấy quiz"
        description="Quiz có thể đã bị xoá."
        action={<Button onClick={() => navigate('/quiz')}>Về trung tâm kiểm tra</Button>}
      />
    );
  }

  const questionItems = items ?? questionsQuery.data ?? [];
  const settings = quizSettings(quiz);

  const reorder = async (index: number, direction: -1 | 1) => {
    const ids = questionItems.map((item) => item.question.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setItems(null); // optimistic refresh via query
    try {
      await reorderQuestions(ids);
      invalidate('questions');
    } catch (error) {
      toast({ title: 'Không đổi được thứ tự', description: errorMessage(error), variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backTo="/quiz"
        backLabel="Trung tâm kiểm tra"
        title={quiz.title}
        description={quiz.description || 'Quản lý ngân hàng câu hỏi của quiz này.'}
        action={
          <>
            <Button variant="outline" onClick={() => setSettingsOpen(true)}>
              <Pencil className="size-4" /> Cài đặt
            </Button>
            <Button onClick={() => navigate(`/quiz/${quiz.id}/run`)} disabled={questionItems.length === 0}>
              <Play className="size-4" /> Làm quiz
            </Button>
            <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>
              <Plus className="size-4" /> Thêm câu hỏi
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline" className="text-2xs">{questionItems.length} câu hỏi</Badge>
          <Badge variant="outline" className="text-2xs">
            {(Object.keys(QUESTION_TYPE_LABELS) as Array<keyof typeof QUESTION_TYPE_LABELS>)
              .filter((type) => questionItems.some((item) => item.question.type === type))
              .map((type) => QUESTION_TYPE_LABELS[type])
              .join(' · ') || '—'}
          </Badge>
          {settings.question_count && <Badge variant="secondary" className="text-2xs">Lượt làm lấy {settings.question_count} câu</Badge>}
          {settings.time_limit_seconds && <Badge variant="secondary" className="text-2xs">Giới hạn {Math.round(settings.time_limit_seconds / 60)} phút</Badge>}
          {settings.shuffle_questions && <Badge variant="secondary" className="text-2xs">Tráo câu hỏi</Badge>}
          {settings.shuffle_options && <Badge variant="secondary" className="text-2xs">Tráo phương án</Badge>}
        </div>
      </PageHeader>

      {questionsQuery.isLoading ? (
        <LoadingState label="Đang tải câu hỏi…" />
      ) : questionItems.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Quiz chưa có câu hỏi"
          description="Thêm câu hỏi đầu tiên — hỗ trợ một đáp án, nhiều đáp án, Đúng/Sai và trả lời ngắn."
          action={
            <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>
              <Plus className="size-4" /> Thêm câu hỏi
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {questionItems.map((item, index) => (
            <Card key={item.question.id}>
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">Câu {index + 1}</span>
                      <Badge variant="secondary" className="text-2xs">{QUESTION_TYPE_LABELS[item.question.type]}</Badge>
                      <Badge variant="outline" className="text-2xs">
                        {item.question.difficulty === 'easy' ? 'Dễ' : item.question.difficulty === 'hard' ? 'Khó' : 'Trung bình'}
                      </Badge>
                      {item.question.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-2xs">{tag}</Badge>
                      ))}
                    </div>
                    <MarkdownContent className="mini-prose" markdown={item.question.prompt_markdown} />
                    <ul className="mt-2 space-y-1">
                      {item.options.map((option) => (
                        <li key={option.id} className="flex items-center gap-2 text-xs">
                          <span className={option.is_correct ? 'font-semibold text-success' : 'text-muted-foreground'}>
                            {option.is_correct ? '✓' : '○'}
                          </span>
                          <MarkdownContent className="inline" markdown={option.label_markdown} />
                        </li>
                      ))}
                    </ul>
                    {item.question.type === 'short' && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Đáp án chấp nhận: <span className="font-medium text-foreground">{(item.question.answer_key.accepted ?? []).join(' · ')}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label="Đưa lên" disabled={index === 0} onClick={() => void reorder(index, -1)}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Đưa xuống" disabled={index === questionItems.length - 1} onClick={() => void reorder(index, 1)}>
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Sửa câu hỏi" onClick={() => { setEditing(item); setEditorOpen(true); }}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Xoá câu hỏi" className="text-destructive hover:text-destructive" onClick={() => setDeleting(item)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <QuestionEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        scope={{ quiz_id: quiz.id, subject_id: quiz.subject_id, chapter_id: quiz.chapter_id, lesson_id: quiz.lesson_id }}
        existing={editing}
        onSaved={() => invalidate('questions', 'quizzes')}
      />

      <QuizFormDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        existing={quiz}
        subjects={(subjectsQuery.data ?? []).map((subject) => ({ id: subject.id, title: subject.title }))}
        chapters={(chaptersQuery.data ?? []).map((chapter) => ({ id: chapter.id, title: chapter.title, subject_id: chapter.subject_id }))}
        onSaved={() => invalidate('quizzes')}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Xoá câu hỏi?"
        description="Câu hỏi sẽ bị xoá khỏi quiz. Lịch sử các lượt làm bài cũ vẫn giữ nguyên bản ghi trả lời."
        confirmLabel="Xoá câu hỏi"
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteQuestion(deleting.question.id);
            setDeleting(null);
            invalidate('questions');
            toast({ title: 'Đã xoá câu hỏi', variant: 'success' });
          } catch (error) {
            toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
          }
        }}
      />

      <Link to="/history" className="inline-block text-xs font-medium text-primary hover:underline">
        Xem lịch sử làm các quiz này →
      </Link>
    </div>
  );
}
