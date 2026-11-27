/**
 * Directive preprocessing.
 *
 * Lesson markdown uses :::container directives (callouts, reveal blocks) and
 * :::question{key="..."} leaf directives. react-markdown drops raw HTML, so we
 * translate every directive into a FENCED CODE BLOCK whose info string carries
 * the directive kind + attributes, and whose body is the original markdown.
 * The custom `pre` renderer in MarkdownContent turns these back into real UI,
 * including nested markdown rendering — a path we know renders reliably.
 */

export interface ParsedDirective {
  kind: 'info' | 'success' | 'warning' | 'danger' | 'tip' | 'note' | 'reveal' | 'question';
  attr: string;
  body: string;
}

interface OpenDirective {
  kind: string;
  attr: string;
  fence: string;
}

function parseInfoString(rest: string): { kind: string; attr: string } {
  // `question{key="vec-meaning"}` | `reveal{title="..."}` | `info A title here`
  const brace = rest.indexOf('{');
  if (brace >= 0) {
    const kind = rest.slice(0, brace).trim();
    const restAfter = rest.slice(brace);
    const close = restAfter.lastIndexOf('}');
    const attrs = close >= 0 ? restAfter.slice(1, close) : restAfter.slice(1);
    const keyMatch = /(?:^|\s)key\s*=\s*["']([^"']*)["']/.exec(attrs);
    const titleMatch = /(?:^|\s)title\s*=\s*["']([^"']*)["']/.exec(attrs);
    return { kind, attr: keyMatch?.[1] ?? titleMatch?.[1] ?? '' };
  }
  const space = rest.indexOf(' ');
  if (space < 0) return { kind: rest.trim(), attr: '' };
  return { kind: rest.slice(0, space).trim(), attr: rest.slice(space + 1).trim() };
}

/**
 * Rewrites directive blocks into special fenced blocks:
 *   :::info Title … :::            → ```container-info|Title … ```
 *   :::reveal{title="…"} … :::     → ```container-reveal|… … ```
 *   :::question{key="…"}           → ```qk|… (empty body)
 */
export function preprocessDirectives(markdown: string): string {
  const lines = markdown.split('\n');
  const out: string[] = [];
  const stack: OpenDirective[] = [];

  // Longest existing fence so our generated fences never collide.
  let maxRun = 3;
  for (const line of lines) {
    const m = /^\s*(`{3,}|~{3,})/.exec(line);
    if (m) maxRun = Math.max(maxRun, m[1].length);
  }
  const fence = '`'.repeat(maxRun + 1);

  let inCodeFence = false;
  let codeFenceToken = '';

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!inCodeFence) {
        inCodeFence = true;
        codeFenceToken = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === codeFenceToken && fenceMatch[1].length >= codeFenceToken.length && line.trim() === fenceMatch[1]) {
        inCodeFence = false;
      }
      // Pass plain fences through untouched.
      out.push(line);
      continue;
    }
    if (inCodeFence) {
      out.push(line);
      continue;
    }

    const directiveMatch = /^(::{2,3})(.*)$/.exec(line.trim()) ?? (/^::(.*)$/.exec(line.trim()) ? [line.trim(), '::', line.trim().slice(2)] : null);
    if (directiveMatch) {
      const rest = directiveMatch[2].trim();
      if (!rest) {
        // Closing (or stray) fence for a directive block.
        const open = stack.pop();
        if (open) {
          out.push(open.fence);
          continue;
        }
        out.push('');
        continue;
      }
      const { kind, attr } = parseInfoString(rest);
      const supported = ['info', 'success', 'warning', 'danger', 'tip', 'note', 'reveal', 'question'];
      if (!supported.includes(kind)) {
        out.push(line);
        continue;
      }
      void open;
      if (kind === 'question') {
        out.push(fence);
        out.push(`qk|${attr}`);
        out.push('');
        out.push(fence);
        continue;
      }
      stack.push({ kind, attr, fence });
      out.push(fence);
      out.push(`callout|${kind}|${attr}`);
      continue;
    }

    out.push(line);
  }
  // Auto-close any unclosed directives.
  while (stack.length > 0) {
    stack.pop();
    out.push(fence);
  }
  return out.join('\n');
}

export function parseContainerInfo(lang: string): { kind: string; attr: string } | null {
  if (!lang.startsWith('container-')) return null;
  const rest = lang.slice('container-'.length);
  const sep = rest.indexOf('|');
  if (sep < 0) return { kind: rest, attr: '' };
  return { kind: rest.slice(0, sep), attr: rest.slice(sep + 1) };
}
