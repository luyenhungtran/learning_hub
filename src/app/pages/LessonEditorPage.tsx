import * as React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Bold,
  BookOpen,
  Code,
  Copy,
  Heading2,
  Heading3,
  HelpCircle,
  Image,
  Italic,
  List,
  ListOrdered,
  MessageSquareQuote,
  Plus,
  Sigma,
  Table,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { MarkdownContent } from '@/features/content/MarkdownContent';
import { QuestionEditorDialog } from '@/features/quizzes/QuestionEditorDialog';
import { deleteLesson, duplicateLesson, updateLesson } from '@/features/lessons/api';
import { getChapterSubjectId } from '@/features/lessons/lesson-page-data';
import {
  deleteQuestion,
  ensureInlineQuiz,
  listQuestionsWithOptions,
  reorderQuestions,
  type QuestionWithOptions,
} from '@/features/quizzes/api';
import { useLesson, useTableInvalidator } from '@/hooks/queries';
import { useToast } from '@/components/ui/toast-context';
import { errorMessage, readingTimeFromMarkdown } from '@/lib/utils';

interface MetaState {
  title: string;
  description: string;
  estimated_minutes: number;
  status: 'draft' | 'published';
  objectives: string[];
  key_concepts: string[];
  summary_markdown: string;
}

const SNIPPETS: Array<{ icon: React.ComponentType<{ className?: string }>; label: string; wrap?: [string, string]; block?: string }> = [
  { icon: Bold, label: 'Đậm', wrap: ['**', '**'] },
  { icon: Italic, label: 'Nghiêng', wrap: ['*', '*'] },
  { icon: Code, label: 'Inline code', wrap: ['`', '`'] },
  { icon: Heading2, label: 'H2', block: '\n## Tiêu đề mục\n' },
  { icon: Heading3, label: 'H3', block: '\n### Tiêu đề phụ\n' },
  { icon: List, label: 'Gạch đầu dòng', block: '\n- Mục một\n- Mục hai\n' },
  { icon: ListOrdered, label: 'Đánh số', block: '\n1. Bước một\n2. Bước hai\n' },
  { icon: Sigma, label: 'Công thức', block: '\n$$\nP(A \\cup B) = P(A) + P(B) - P(A \\cap B)\n$$\n' },
  { icon: MessageSquareQuote, label: 'Callout', block: '\n:::info Tiêu đề\nNội dung nhấn mạnh.\n:::\n' },
  { icon: Table, label: 'Bảng', block: '\n| Cột A | Cột B |\n| --- | --- |\n| Giá trị 1 | Giá trị 2 |\n' },
  { icon: Code, label: 'Code block', block: '\n```python\nimport numpy as np\n\nprint(np.array([1, 2, 3]).mean())\n```\n' },
  { icon: Image, label: 'Ảnh', block: '\n![Chú thích ảnh](https://)\n' },
  { icon: HelpCircle, label: 'Câu hỏi nhúng', block: '\n:::question{key="cau-hoi-moi"}\n' },
];

export default function LessonEditorPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const invalidate = useTableInvalidator();
  const { toast } = useToast();

  const lessonQuery = useLesson(lessonId);
  const lesson = lessonQuery.data;

  const [meta, setMeta] = React.useState<MetaState | null>(null);
  const [content, setContent] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [subjectId, setSubjectId] = React.useState<string | null>(null);
  const [chapterId, setChapterId] = React.useState<string | null>(null);

  const [inlineQuizId, setInlineQuizId] = React.useState<string | null>(null);
  const [inlineQuestions, setInlineQuestions] = React.useState<QuestionWithOptions[]>([]);
  const [questionEditorOpen, setQuestionEditorOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] = React.useState<QuestionWithOptions | null>(null);
  const [deletingQuestion, setDeletingQuestion] = React.useState<QuestionWithOptions | null>(null);

  React.useEffect(() => {
    if (lesson) {
      setMeta({
        title: lesson.title,
        description: lesson.description,
        estimated_minutes: lesson.estimated_minutes,
        status: lesson.status,
        objectives: lesson.objectives,
        key_concepts: lesson.key_concepts,
        summary_markdown: lesson.summary_markdown,
      });
      setContent(lesson.content_markdown);
      setDirty(false);
      setChapterId(lesson.chapter_id);
    }
  }, [lesson]);

  React.useEffect(() => {
    if (!chapterId) return;
    void getChapterSubjectId(chapterId).then(setSubjectId);
  }, [chapterId]);

  // Ensure the inline quiz exists, then load its questions.
  const reloadInlineQuestions = React.useCallback(async () => {
    if (!lesson || !subjectId || !chapterId) return;
    const quiz = await ensureInlineQuiz({
      subject_id: subjectId,
      chapter_id: chapterId,
      lesson_id: lesson.id,
      lesson_title: lesson.title,
    });
    setInlineQuizId(quiz.id);
    setInlineQuestions(await listQuestionsWithOptions(quiz.id));
  }, [lesson, subjectId, chapterId]);

  React.useEffect(() => {
    void reloadInlineQuestions().catch((error) => {
      toast({ title: 'Không tải được câu hỏi nhúng', description: errorMessage(error), variant: 'error' });
    });
  }, [reloadInlineQuestions, toast]);

  // Guard against losing unsaved edits.
  React.useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  if (lessonQuery.error) return <ErrorState error={lessonQuery.error} onRetry={lessonQuery.refetch} />;
  if (lessonQuery.isLoading || !lesson || !meta) return <LoadingState label="Đang mở trình soạn thảo…" />;

  const insertAtCursor = (text: string, wrap?: [string, string]) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.slice(start, end);
    const inserted = wrap ? `${wrap[0]}${selected || ''}${wrap[1]}` : text;
    const next = content.slice(0, start) + inserted + content.slice(end);
    setContent(next);
    setDirty(true);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = wrap ? start + wrap[0].length + selected.length : start + inserted.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const save = async () => {
    if (!meta.title.trim()) {
      toast({ title: 'Chưa lưu được', description: 'Tên bài học không được để trống.', variant: 'error' });
      return;
    }
    setSaving(true);
    try {
      await updateLesson(lesson.id, {
        title: meta.title.trim(),
        description: meta.description.trim(),
        estimated_minutes: meta.estimated_minutes,
        status: meta.status,
        objectives: meta.objectives.filter((o) => o.trim()),
        key_concepts: meta.key_concepts.filter((k) => k.trim()),
        summary_markdown: meta.summary_markdown,
        content_markdown: content,
        ...(meta.status === 'published' && !lesson.published_at ? { published_at: new Date().toISOString() } : {}),
      });
      setDirty(false);
      invalidate('lessons', 'questions', 'activity');
      toast({ title: 'Đã lưu bài học', description: meta.title, variant: 'success' });
    } catch (error) {
      toast({ title: 'Lưu thất bại', description: errorMessage(error), variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const autoReadingTime = () => {
    setMeta((current) => (current ? { ...current, estimated_minutes: readingTimeFromMarkdown(content) } : current));
    setDirty(true);
  };

  const editorToolbar = (
    <div className="flex flex-wrap gap-1 border-b border-border bg-muted/40 px-2 py-1.5">
      {SNIPPETS.map((snippet, index) => (
        <button
          key={`${snippet.label}-${index}`}
          type="button"
          title={snippet.label}
          onClick={() => (snippet.wrap ? insertAtCursor('', snippet.wrap) : insertAtCursor(snippet.block ?? ''))}
          className="rounded p-1.5 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
        >
          <snippet.icon className="size-3.5" />
        </button>
      ))}
      <span className="ml-auto flex items-center gap-2 pr-1 text-2xs text-muted-foreground">
        {content.trim() ? `${readingTimeFromMarkdown(content)} phút đọc ước tính` : ''}
      </span>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        backTo={`/lessons/${lesson.id}`}
        backLabel="Xem bài học"
        title={`Soạn thảo: ${lesson.title}`}
        description="Viết nội dung bằng Markdown, chèn công thức LaTeX, code, callout và câu hỏi tương tác."
        action={
          <>
            <Button variant="outline" onClick={() => navigate(`/lessons/${lesson.id}`)}>
              <BookOpen className="size-4" /> Xem bài học
            </Button>
            <Button onClick={() => void save()} disabled={saving || !dirty}>
              {saving ? 'Đang lưu…' : dirty ? 'Lưu thay đổi' : 'Đã lưu'}
            </Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {dirty && <Badge variant="warning" className="text-2xs">Có thay đổi chưa lưu</Badge>}
          <Badge variant={meta.status === 'published' ? 'success' : 'secondary'} className="text-2xs">
            {meta.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
          </Badge>
          <button
            type="button"
            className="font-medium text-primary hover:underline"
            onClick={() => {
              if (!dirty) {
                void duplicateLesson(lesson.id).then(() => {
                  invalidate('lessons');
                  toast({ title: 'Đã nhân bản bài học', variant: 'success' });
                });
                return;
              }
              toast({ title: 'Hãy lưu thay đổi trước khi nhân bản.', variant: 'warning' });
            }}
          >
            <Copy className="mr-1 inline size-3" /> Nhân bản bài học
          </button>
          <button
            type="button"
            className="font-medium text-destructive hover:underline"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="mr-1 inline size-3" /> Xoá bài học
          </button>
        </div>
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        {/* Editor column */}
        <div className="min-w-0 space-y-4">
          <Card>
            <CardContent className="space-y-3 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="lesson-edit-title">Tên bài học</Label>
                  <Input
                    id="lesson-edit-title"
                    value={meta.title}
                    onChange={(event) => { setMeta({ ...meta, title: event.target.value }); setDirty(true); }}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="lesson-edit-description">Mô tả ngắn</Label>
                  <Input
                    id="lesson-edit-description"
                    value={meta.description}
                    onChange={(event) => { setMeta({ ...meta, description: event.target.value }); setDirty(true); }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-edit-minutes">Thời gian đọc (phút)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="lesson-edit-minutes"
                      type="number"
                      min={1}
                      max={600}
                      value={meta.estimated_minutes}
                      onChange={(event) => { setMeta({ ...meta, estimated_minutes: Number(event.target.value) || 1 }); setDirty(true); }}
                    />
                    <Button variant="outline" type="button" onClick={autoReadingTime}>Tự tính</Button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-edit-status">Trạng thái</Label>
                  <Select
                    id="lesson-edit-status"
                    value={meta.status}
                    onChange={(event) => { setMeta({ ...meta, status: event.target.value as 'draft' | 'published' }); setDirty(true); }}
                  >
                    <option value="draft">Bản nháp</option>
                    <option value="published">Đã xuất bản</option>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Mục tiêu & khái niệm chính</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(
                [
                  { key: 'objectives' as const, label: 'Mục tiêu học tập (mỗi dòng một mục tiêu)', placeholder: 'Sau bài học bạn sẽ làm được gì…' },
                  { key: 'key_concepts' as const, label: 'Khái niệm chính (mỗi dòng một khái niệm)', placeholder: 'Vectorization, ufunc…' },
                ]
              ).map((list) => (
                <div key={list.key} className="space-y-1.5">
                  <Label htmlFor={`lesson-${list.key}`}>{list.label}</Label>
                  <Textarea
                    id={`lesson-${list.key}`}
                    value={meta[list.key].join('\n')}
                    onChange={(event) => { setMeta({ ...meta, [list.key]: event.target.value.split('\n') }); setDirty(true); }}
                    rows={3}
                    placeholder={list.placeholder}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Nội dung bài học (Markdown)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="write" className="gap-0">
                <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
                  <TabsList className="bg-transparent p-0">
                    <TabsTrigger value="write" className="data-[state=active]:bg-secondary">Soạn thảo</TabsTrigger>
                    <TabsTrigger value="preview" className="data-[state=active]:bg-secondary">Xem trước</TabsTrigger>
                    <TabsTrigger value="split" className="hidden data-[state=active]:bg-secondary lg:block">Song song</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="write" className="mt-0">
                  {editorToolbar}
                  <Textarea
                    ref={textareaRef as unknown as React.RefObject<HTMLTextAreaElement>}
                    value={content}
                    onChange={(event) => { setContent(event.target.value); setDirty(true); }}
                    className="min-h-[480px] rounded-none border-0 font-mono text-[13px] leading-relaxed focus-visible:ring-0"
                    spellCheck={false}
                    placeholder={'# Bài học của bạn\n\nViết Markdown tại đây — hỗ trợ **đậm**, `code`, bảng, hình ảnh, công thức $LaTeX$ và câu hỏi :::question{key="..."}'}
                  />
                </TabsContent>

                <TabsContent value="preview" className="mt-0 px-6 py-5">
                  {content.trim() ? (
                    <MarkdownContent
                      markdown={content}
                      renderQuestion={(key) => {
                        const found = inlineQuestions.find((q) => q.question.embed_key === key);
                        return found ? (
                          <div className="rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-xs font-medium text-accent-foreground">
                            [Câu hỏi nhúng] {found.question.prompt_markdown.slice(0, 120)}
                          </div>
                        ) : (
                          <div className="rounded-lg border border-dashed border-warning/50 bg-warning/5 px-4 py-3 text-xs text-muted-foreground">
                            Chưa có câu hỏi với key <code className="font-mono">{key}</code>
                          </div>
                        );
                      }}
                    />
                  ) : (
                    <p className="py-12 text-center text-sm text-muted-foreground">Chưa có nội dung để xem trước.</p>
                  )}
                </TabsContent>

                <TabsContent value="split" className="mt-0 grid grid-cols-2 divide-x divide-border">
                  <div>
                    {editorToolbar}
                    <Textarea
                      value={content}
                      onChange={(event) => { setContent(event.target.value); setDirty(true); }}
                      className="min-h-[480px] rounded-none border-0 font-mono text-[13px] leading-relaxed focus-visible:ring-0"
                      spellCheck={false}
                    />
                  </div>
                  <div className="max-h-[560px] overflow-y-auto px-5 py-5">
                    <MarkdownContent markdown={content} />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Tóm tắt cuối bài</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={meta.summary_markdown}
                onChange={(event) => { setMeta({ ...meta, summary_markdown: event.target.value }); setDirty(true); }}
                rows={3}
                placeholder="Tóm tắt ngắn gọn những điểm cốt lõi của bài học…"
              />
            </CardContent>
          </Card>
        </div>

        {/* Inline questions column */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm">Câu hỏi tương tác nhúng</CardTitle>
              <Badge variant="outline" className="text-2xs">{inlineQuestions.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-2xs leading-relaxed text-muted-foreground">
                Câu hỏi được nhúng vào nội dung bằng khối <code className="font-mono">:::question{'{key="…"}'}</code>. Nhấn
                nút chèn để đưa key vào vị trí con trỏ.
              </p>
              {inlineQuestions.length === 0 && (
                <p className="rounded-lg border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
                  Chưa có câu hỏi nào.
                </p>
              )}
              <ul className="space-y-1.5">
                {inlineQuestions.map((item, index) => (
                  <li key={item.question.id} className="rounded-lg border border-border px-2.5 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">{item.question.prompt_markdown.replace(/[*_`$]/g, '').slice(0, 70) || '(trống)'}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1 text-2xs text-muted-foreground">
                          <code className="font-mono">{item.question.embed_key ?? item.question.id.slice(0, 8)}</code>
                          <Badge variant="secondary" className="text-2xs">{item.question.type}</Badge>
                        </p>
                      </div>
                      <span className="flex shrink-0 gap-0.5">
                        <Button variant="ghost" size="icon-sm" aria-label="Chèn vào nội dung" onClick={() => insertAtCursor(`\n:::question{key="${item.question.embed_key ?? ''}"}\n`)}>
                          <Plus className="size-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label="Di chuyển lên" disabled={index === 0}
                          onClick={async () => {
                            const ids = inlineQuestions.map((q) => q.question.id);
                            [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
                            await reorderQuestions(ids);
                            await reloadInlineQuestions();
                            invalidate('questions');
                          }}>
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label="Di chuyển xuống" disabled={index === inlineQuestions.length - 1}
                          onClick={async () => {
                            const ids = inlineQuestions.map((q) => q.question.id);
                            [ids[index + 1], ids[index]] = [ids[index], ids[index + 1]];
                            await reorderQuestions(ids);
                            await reloadInlineQuestions();
                            invalidate('questions');
                          }}>
                          <ArrowDown className="size-3.5" />
                        </Button>
                      </span>
                    </div>
                    <div className="mt-1 flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setEditingQuestion(item); setQuestionEditorOpen(true); }}>
                        Sửa
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeletingQuestion(item)}>
                        Xoá
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => { setEditingQuestion(null); setQuestionEditorOpen(true); }}
                disabled={!inlineQuizId}
              >
                <Plus className="size-3.5" /> Thêm câu hỏi nhúng
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {inlineQuizId && subjectId && (
        <QuestionEditorDialog
          open={questionEditorOpen}
          onOpenChange={setQuestionEditorOpen}
          scope={{ quiz_id: inlineQuizId, subject_id: subjectId, chapter_id: chapterId, lesson_id: lesson.id }}
          existing={editingQuestion}
          onSaved={() => {
            void reloadInlineQuestions();
            invalidate('questions', 'lessons');
          }}
        />
      )}

      <ConfirmDialog
        open={deletingQuestion !== null}
        onOpenChange={(open) => !open && setDeletingQuestion(null)}
        title="Xoá câu hỏi nhúng?"
        description="Câu hỏi và các đáp án của nó sẽ bị xoá. Lịch sử trả lời cũ vẫn được giữ lại trong các lượt làm bài trước đó."
        confirmLabel="Xoá câu hỏi"
        onConfirm={async () => {
          if (!deletingQuestion) return;
          try {
            await deleteQuestion(deletingQuestion.question.id);
            setDeletingQuestion(null);
            await reloadInlineQuestions();
            invalidate('questions', 'lessons');
            toast({ title: 'Đã xoá câu hỏi', variant: 'success' });
          } catch (error) {
            toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
          }
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Xoá bài học?"
        description={`"${lesson.title}" cùng nội dung, câu hỏi nhúng và tiến độ học sẽ bị xoá vĩnh viễn.`}
        confirmLabel="Xoá bài học"
        onConfirm={async () => {
          try {
            await deleteLesson(lesson.id);
            invalidate('lessons', 'quizzes', 'progress', 'activity');
            toast({ title: 'Đã xoá bài học', variant: 'success' });
            navigate(`/courses/${subjectId ?? ''}`);
          } catch (error) {
            toast({ title: 'Xoá thất bại', description: errorMessage(error), variant: 'error' });
          }
        }}
      />
    </div>
  );
}
