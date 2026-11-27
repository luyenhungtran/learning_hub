import * as React from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eraser,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PythonEditor } from './PythonEditor';
import {
  DEFAULT_PYODIDE_URL,
  PythonRunner,
  type PlaygroundStatus,
} from './python-runner';

type OutputKind = 'stdout' | 'stderr' | 'system';

interface OutputEntry {
  kind: OutputKind;
  text: string;
}

const STATUS_LABEL: Record<PlaygroundStatus, string> = {
  idle: 'Sẵn sàng',
  loading: 'Đang tải Python…',
  packages: 'Đang nạp thư viện…',
  running: 'Đang chạy…',
  done: 'Hoàn tất',
  error: 'Có lỗi',
  timeout: 'Đã dừng',
};

function isBusy(status: PlaygroundStatus): boolean {
  return status === 'loading' || status === 'packages' || status === 'running';
}

export interface PythonPlaygroundProps {
  code: string;
  /** Optional override for self-hosted Pyodide builds. */
  pyodideUrl?: string;
  /** Execution limit in milliseconds (default 12s). */
  timeoutMs?: number;
}

/**
 * Inline, reusable Python playground used for self-contained lesson examples.
 *
 * - Pyodide runs in a Web Worker, so the page never freezes.
 * - `input()` reads from the multi-line STDIN box.
 * - Run / Reset / Clear Output / Copy are always available.
 * - Timeouts terminate the worker and start a fresh one on the next Run.
 */
export function PythonPlayground({
  code,
  pyodideUrl = DEFAULT_PYODIDE_URL,
  timeoutMs = 12_000,
}: PythonPlaygroundProps) {
  const [value, setValue] = React.useState(code);
  const [stdin, setStdin] = React.useState('');
  const [stdinOpen, setStdinOpen] = React.useState(() => /\binput\s*\(/.test(code));
  const [output, setOutput] = React.useState<OutputEntry[]>([]);
  const [status, setStatus] = React.useState<PlaygroundStatus>('idle');
  const [duration, setDuration] = React.useState<number | null>(null);
  const [copied, setCopied] = React.useState(false);
  // Long lessons contain many runnable examples. Mount CodeMirror only when a
  // playground approaches the viewport so the reading page stays responsive.
  const [editorActive, setEditorActive] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  const runnerRef = React.useRef<PythonRunner | null>(null);

  React.useEffect(() => {
    return () => {
      runnerRef.current?.dispose();
      runnerRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    const host = containerRef.current;
    if (!host || editorActive) return;

    let done = false;
    let observer: IntersectionObserver | null = null;
    const cleanup = () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      observer?.disconnect();
    };
    const activate = () => {
      if (done) return;
      done = true;
      setEditorActive(true);
      cleanup();
    };
    // Scroll/resize fallback keeps activation working in environments where
    // IntersectionObserver callbacks are throttled (e.g. background tabs).
    const check = () => {
      const rect = host.getBoundingClientRect();
      if (rect.top < window.innerHeight + 400 && rect.bottom > -400) activate();
    };
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) activate();
        },
        { rootMargin: '400px 0px' },
      );
      observer.observe(host);
    }
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
    return cleanup;
  }, [editorActive]);

  React.useEffect(() => {
    setValue(code);
    setOutput([]);
    setStatus('idle');
    setDuration(null);
  }, [code]);

  const append = React.useCallback((kind: OutputKind, text: string) => {
    if (!text) return;
    setOutput((previous) => [...previous, { kind, text }]);
  }, []);

  const run = React.useCallback(() => {
    if (isBusy(status)) return;
    setOutput([]);
    setDuration(null);
    setStatus('loading');
    const runner = runnerRef.current ?? new PythonRunner(pyodideUrl, timeoutMs);
    runnerRef.current = runner;
    runner.run(value, stdin, {
      onStatus: (next) => setStatus(next),
      onStdout: (text) => append('stdout', text),
      onStderr: (text) => append('stderr', text),
      onDone: ({ durationMs }) => {
        setDuration(durationMs);
      },
    });
  }, [append, pyodideUrl, status, stdin, timeoutMs, value]);

  const reset = React.useCallback(() => {
    runnerRef.current?.reset();
    setValue(code);
    setOutput([]);
    setStatus('idle');
    setDuration(null);
  }, [code]);

  const clearOutput = React.useCallback(() => {
    setOutput([]);
    setDuration(null);
    if (!isBusy(status)) setStatus('idle');
  }, [status]);

  const copy = React.useCallback(() => {
    void navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => undefined);
  }, [value]);

  const busy = isBusy(status);

  return (
    <div ref={containerRef} className="python-playground my-5 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Terminal className="size-3.5 text-primary" />
          Python playground
          <span className="rounded-full border border-border px-1.5 py-0.5 text-2xs font-normal text-muted-foreground">
            Pyodide · Python 3
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button size="sm" onClick={run} disabled={busy} aria-label="Chạy code Python">
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
            Run
          </Button>
          <Button size="sm" variant="ghost" onClick={reset} aria-label="Khôi phục code ban đầu và xoá trạng thái">
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
          <Button size="sm" variant="ghost" onClick={clearOutput} aria-label="Xoá output">
            <Eraser className="size-3.5" />
            Clear Output
          </Button>
          <Button size="sm" variant="ghost" onClick={copy} aria-label="Sao chép code">
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copied ? 'Đã chép' : 'Copy'}
          </Button>
        </div>
      </div>

      {editorActive ? (
        <PythonEditor value={value} onChange={setValue} ariaLabel="Python playground code" />
      ) : (
        <pre className="python-playground-preview m-0 overflow-x-auto whitespace-pre bg-[hsl(var(--code-bg))] px-3 py-2.5 font-mono text-xs leading-relaxed text-[hsl(var(--code-fg))]">
          {value}
        </pre>
      )}

      <div className="border-t border-border bg-surface">
        <button
          type="button"
          onClick={() => setStdinOpen((open) => !open)}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-2xs font-medium text-muted-foreground transition hover:text-foreground"
          aria-expanded={stdinOpen}
        >
          {stdinOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          STDIN — dữ liệu cho input() (mỗi giá trị một dòng)
        </button>
        {stdinOpen && (
          <div className="px-3 pb-2">
            <textarea
              value={stdin}
              onChange={(event) => setStdin(event.target.value)}
              rows={3}
              spellCheck={false}
              placeholder={'Ví dụ:\n10\n20\n30'}
              className="w-full resize-y rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Dữ liệu nhập chuẩn cho chương trình Python"
            />
          </div>
        )}
      </div>

      <div className="border-t border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[hsl(var(--code-bg))] px-3 py-1.5 text-2xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-medium">
            <Terminal className="size-3" />
            Console
          </span>
          <span className="flex items-center gap-2 tabular-nums">
            <span className={status === 'error' || status === 'timeout' ? 'text-destructive' : undefined}>
              {STATUS_LABEL[status]}
            </span>
            {duration !== null && <span>{Math.round(duration)} ms</span>}
          </span>
        </div>
        <pre className="max-h-80 min-h-[3.25rem] overflow-auto whitespace-pre-wrap break-words bg-[hsl(var(--code-bg))] px-3 py-2.5 font-mono text-xs leading-relaxed text-[hsl(var(--code-fg))]">
          {output.length === 0 ? (
            <span className="text-muted-foreground">
              {busy ? STATUS_LABEL[status] : 'Chưa có output. Bấm Run để chạy đoạn code này.'}
            </span>
          ) : (
            output.map((entry, index) => (
              <span
                key={index}
                className={
                  entry.kind === 'stderr'
                    ? 'text-destructive'
                    : entry.kind === 'system'
                      ? 'text-muted-foreground'
                      : undefined
                }
              >
                {entry.text}
              </span>
            ))
          )}
        </pre>
      </div>
    </div>
  );
}
