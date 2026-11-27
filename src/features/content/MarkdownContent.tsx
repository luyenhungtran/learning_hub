import * as React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import type { Element, Root } from 'hast';
import { visit } from 'unist-util-visit';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { preprocessDirectives } from './directive-preprocess';
import { PythonPlayground } from '@/features/playground/PythonPlayground';
import { isRunnablePython } from '@/features/playground/runnable';
import 'katex/dist/katex.min.css';

// ---------------------------------------------------------------------------
// Rehype: stable heading ids (drives the right-hand table of contents)
// ---------------------------------------------------------------------------
const rehypeHeadingIds = () => {
  return (tree: Root) => {
    const seen = new Map<string, number>();
    visit(tree, (node) => {
      const el = node as Element;
      if (el.type !== 'element') return;
      if (!['h1', 'h2', 'h3', 'h4'].includes(el.tagName)) return;
      const text = (el.children as Array<{ type: string; value?: string }>)
        .filter((child) => child.type === 'text')
        .map((child) => child.value ?? '')
        .join('')
        .trim();
      if (!text) return;
      const base = slugifyHeading(text);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      el.properties = el.properties ?? {};
      el.properties.id = count === 0 ? base : `${base}-${count}`;
    });
  };
};

function slugifyHeading(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80) || 'section'
  );
}

// ---------------------------------------------------------------------------
// Code block with language label + copy button
// ---------------------------------------------------------------------------
function extractText(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return extractText(props.children ?? '');
  }
  return '';
}

function CodeBlock({
  children,
  renderQuestion,
}: {
  children?: React.ReactNode;
  renderQuestion?: (embedKey: string) => React.ReactNode;
}) {
  const [copied, setCopied] = React.useState(false);

  const child = React.Children.toArray(children)[0] as React.ReactElement | undefined;
  const rawClass = (child?.props as { className?: string | string[] } | undefined)?.className;
  const classNames: string[] = Array.isArray(rawClass) ? rawClass : String(rawClass ?? '').split(/\s+/);
  const language = classNames.find((cls) => cls.startsWith('language-'))?.slice('language-'.length);

  const copy = React.useCallback(() => {
    const text = extractText(children).replace(/\n$/, '');
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => undefined);
  }, [children]);

  // Directive blocks arrive as plain fenced blocks whose first body line is a
  // marker (see directive-preprocess.ts) — this survives any highlighting.
  const text = extractText(children).replace(/^\n+/, '').replace(/\n+$/, '');
  const marker = text.split('\n')[0];
  if (!language && marker.startsWith('qk|')) {
    return <>{renderQuestion?.(marker.slice('qk|'.length).trim())}</>;
  }
  const normalizedLanguage = language?.toLowerCase();
  if ((normalizedLanguage === 'python' || normalizedLanguage === 'py') && isRunnablePython(text)) {
    return <PythonPlayground code={text} />;
  }

  const markerMatch = /^callout\|([a-z]+)\|([^\n]*)/.exec(marker);
  if (markerMatch && !language) {
    const kind = markerMatch[1];
    const attr = markerMatch[2];
    const body = text.split('\n').slice(1).join('\n');
    if (kind === 'reveal') {
      return (
        <Reveal title={attr || undefined}>
          <MarkdownContent markdown={body} renderQuestion={renderQuestion} />
        </Reveal>
      );
    }
    return (
      <Callout variant={kind} title={attr || undefined}>
        <MarkdownContent markdown={body} renderQuestion={renderQuestion} />
      </Callout>
    );
  }

  return (
    <div className="code-block group relative">
      <div className="absolute right-2 top-2 z-10 flex items-center gap-1.5">
        {language && (
          <span className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-2xs uppercase tracking-wide text-muted-foreground backdrop-blur">
            {language}
          </span>
        )}
        <button
          type="button"
          onClick={copy}
          className="rounded border border-border bg-background/80 px-2 py-0.5 text-2xs text-muted-foreground opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100 hover:text-foreground"
        >
          {copied ? 'Đã chép ✓' : 'Chép'}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Callouts (:::info / :::warning / :::tip / ...)
// ---------------------------------------------------------------------------
const CALLOUT_META: Record<string, { label: string; icon: string; className: string }> = {
  info: { label: 'Thông tin', icon: 'ℹ', className: 'callout-info' },
  success: { label: 'Kết luận', icon: '✓', className: 'callout-success' },
  warning: { label: 'Lưu ý', icon: '⚠', className: 'callout-warning' },
  danger: { label: 'Cẩn thận', icon: '✖', className: 'callout-danger' },
  tip: { label: 'Mẹo', icon: '💡', className: 'callout-tip' },
  note: { label: 'Ghi chú', icon: '📝', className: 'callout-note' },
};

function Callout({
  variant = 'info',
  title,
  children,
}: {
  variant?: string;
  title?: string;
  children?: React.ReactNode;
}) {
  const meta = CALLOUT_META[variant] ?? CALLOUT_META.info;
  return (
    <div className={`callout ${meta.className}`}>
      <p className="callout-title">
        <span aria-hidden className="callout-icon">{meta.icon}</span>
        {title ?? meta.label}
      </p>
      <div className="callout-body mini-prose">{children}</div>
    </div>
  );
}

/** :::reveal{title="..."} — collapsed hint / answer block. */
function Reveal({ title, children }: { title?: string; children?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="reveal-block">
      <button type="button" className="reveal-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className={`reveal-chevron ${open ? 'open' : ''}`} aria-hidden>▸</span>
        {title ?? 'Gợi ý & đáp án'}
      </button>
      {open && <div className="reveal-body mini-prose">{children}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Public renderer
// ---------------------------------------------------------------------------
export interface MarkdownContentProps {
  markdown: string;
  /** Renders an embedded `:::question{key="..."}` block. */
  renderQuestion?: (embedKey: string) => React.ReactNode;
  className?: string;
}

/** react-markdown's Components type is strict; our directive tags are dynamic. */
type LooseComponents = Record<string, React.ComponentType<Record<string, React.ReactNode>>>;

const makeComponents = (renderQuestion?: (embedKey: string) => React.ReactNode): LooseComponents => ({
  pre: ((props: Record<string, React.ReactNode>) => (
    <CodeBlock renderQuestion={renderQuestion}>{props.children}</CodeBlock>
  )) as unknown as LooseComponents['pre'],
  callout: Callout as unknown as LooseComponents['callout'],
  reveal: Reveal as unknown as LooseComponents['reveal'],
  a: ((props: Record<string, React.ReactNode>) => {
    const { href, children } = props as { href?: string; children?: React.ReactNode };
    return (
      <a
        href={href}
        target={href?.startsWith('#') ? undefined : '_blank'}
        rel={href?.startsWith('#') ? undefined : 'noreferrer noopener'}
      >
        {children}
      </a>
    );
  }) as unknown as LooseComponents['a'],
  img: ((props: Record<string, React.ReactNode>) => {
    const { src, alt } = props as { src?: string; alt?: string };
    const imageSrc = src && /^\/(artif-self|illustrations)\//.test(src)
      ? `${import.meta.env.BASE_URL}${src.slice(1)}`
      : src;
    return <img src={imageSrc} alt={alt ?? ''} loading="lazy" />;
  }) as unknown as LooseComponents['img'],
});

export function MarkdownContent({ markdown, renderQuestion, className }: MarkdownContentProps) {
  const components = React.useMemo<Components>(
    () => makeComponents(renderQuestion) as unknown as Components,
    [renderQuestion],
  );
  const processed = React.useMemo(() => preprocessDirectives(markdown), [markdown]);

  if (!markdown.trim()) return null;
  return (
    <div className={`lesson-prose ${className ?? ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { detect: false }], rehypeHeadingIds]}
        components={components}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}
