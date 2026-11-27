import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Folder, ListTree, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDebounce } from '@/hooks/useDebounce';
import { useSearch } from '@/hooks/queries';
import { useAllLessons } from '@/hooks/queries';

const ENTITY_LABELS: Record<string, string> = {
  subject: 'Khoá học',
  chapter: 'Chương',
  lesson: 'Bài học',
};

/** Global search page (titles + lesson content, executed in PostgreSQL). */
export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const initial = params.get('q') ?? '';
  const [query, setQuery] = React.useState(initial);
  const debounced = useDebounce(query, 350);
  const lessonsQuery = useAllLessons();

  React.useEffect(() => {
    if (debounced.trim()) setParams(debounced.trim());
    else setParams({});
  }, [debounced, setParams]);

  const searchQuery = useSearch(debounced);
  const results = React.useMemo(() => searchQuery.data ?? [], [searchQuery.data]);

  const grouped = React.useMemo(() => {
    const groups = new Map<string, typeof results>();
    for (const result of results) {
      const list = groups.get(result.entity_type) ?? [];
      list.push(result);
      groups.set(result.entity_type, list);
    }
    return [...groups.entries()];
  }, [results]);

  return (
    <div className="space-y-5">
      <PageHeader title="Tìm kiếm" description="Tìm trong tên khoá học, chương, bài học và toàn bộ nội dung bài học." />

      <label className="relative flex max-w-xl items-center">
        <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nhập từ khoá (ví dụ: bayes, vectorization, groupby…)"
          autoFocus
          className="h-10 w-full rounded-lg border border-input bg-surface pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      {debounced.trim().length < 2 ? (
        <p className="text-sm text-muted-foreground">Nhập ít nhất 2 ký tự để bắt đầu tìm kiếm.</p>
      ) : searchQuery.isFetching ? (
        <LoadingState label="Đang tìm kiếm…" />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Search}
          title={`Không tìm thấy kết quả cho «${debounced}»`}
          description="Thử từ khoá khác hoặc kiểm tra chính tả."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([entityType, items]) => (
            <div key={entityType}>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {entityType === 'subject' ? <Folder className="size-3.5" /> : entityType === 'chapter' ? <ListTree className="size-3.5" /> : <BookOpen className="size-3.5" />}
                {ENTITY_LABELS[entityType] ?? entityType} ({items.length})
              </p>
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y divide-border">
                    {items.map((result) => {
                      const lessonHref =
                        result.entity_type === 'lesson' && result.lesson_id
                          ? `/lessons/${result.lesson_id}`
                          : result.entity_type === 'subject'
                            ? `/courses/${result.entity_id}`
                            : null;
                      return (
                        <li key={`${result.entity_type}-${result.entity_id}`}>
                          {lessonHref ? (
                            <button
                              type="button"
                              onClick={() => navigate(lessonHref)}
                              className="block w-full px-4 py-3 text-left transition hover:bg-secondary/60"
                            >
                              <ResultRow result={result} />
                            </button>
                          ) : (
                            <Link to={`/courses/${result.subject_id}`} className="block px-4 py-3 transition hover:bg-secondary/60">
                              <ResultRow result={result} />
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      )}

      {debounced.trim().length >= 2 && !searchQuery.isFetching && results.length === 0 && (lessonsQuery.data ?? []).length === 0 && (
        <p className="text-xs text-muted-foreground">Gợi ý: chưa có bài học nào — hãy tạo khoá học và bài học trước.</p>
      )}
    </div>
  );
}

function ResultRow({ result }: { result: import('@/types/database').SearchResultRow }) {
  // ts_headline marks hits with **…** — escape everything, then restore the
  // markers as <strong> so the highlight is safe to inject.
  const html = result.snippet
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{result.title}</span>
        <Badge variant="outline" className="text-2xs">{result.subtitle}</Badge>
      </div>
      {result.snippet && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </>
  );
}
