import { visit } from 'unist-util-visit';
import type { Node } from 'unist';

/**
 * remark-directive renders containers as raw elements named after the
 * directive (`:::info` -> element `info`). This plugin maps every supported
 * directive to a dedicated tag name + data attributes so the React renderer
 * can pick a component for each kind.
 *
 * Supported syntax (used by lesson markdown):
 *   :::info A title         callout container with a label
 *   :::question{key="..."}  leaf directive embedding an interactive question
 *   :::reveal{title="..."}  collapsed reveal-answer block
 */
interface DirectiveNode extends Node {
  type: string;
  name?: string;
  label?: string | null;
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

export const remarkDirectives = () => {
  return (tree: Node) => {
    visit(tree, (node) => {
      const directive = node as DirectiveNode;
      if (directive.type !== 'containerDirective' && directive.type !== 'leafDirective') return;

      const name = directive.name ?? '';
      const props = directive.data?.hProperties ?? {};
      directive.data = directive.data ?? {};

      if (directive.type === 'containerDirective') {
        switch (name) {
          case 'info':
          case 'success':
          case 'warning':
          case 'danger':
          case 'tip':
          case 'note': {
            directive.data.hName = 'callout';
            directive.data.hProperties = {
              variant: name,
              ...(directive.label ? { title: directive.label } : {}),
            };
            return;
          }
          case 'reveal': {
            directive.data.hName = 'reveal';
            directive.data.hProperties = {
              ...props,
              title: props.title ?? directive.label ?? 'Gợi ý & đáp án',
            };
            return;
          }
          default:
            return;
        }
      }

      if (directive.type === 'leafDirective' && name === 'question') {
        directive.data.hName = 'question';
        directive.data.hProperties = { embedKey: String(props.key ?? props.embedKey ?? '') };
      }
    });
  };
};

interface HeadingNode extends Omit<Node, 'type'> {
  type?: string;
  tagName?: string;
  children?: Array<{ type: string; value?: string }>;
  properties?: Record<string, unknown>;
}

/** Extracts ordered (depth, text, id) TOC entries from a rendered root node. */
export function collectHeadings(root: Node): Array<{ depth: number; text: string; id: string }> {
  const headings: Array<{ depth: number; text: string; id: string }> = [];
  visit(root, (node) => {
    const el = node as HeadingNode;
    if (el.type !== 'element') return;
    if (el.tagName !== 'h2' && el.tagName !== 'h3') return;
    const text = (el.children ?? [])
      .filter((child) => child.type === 'text')
      .map((child) => child.value ?? '')
      .join('')
      .trim();
    if (!text) return;
    headings.push({
      depth: el.tagName === 'h2' ? 2 : 3,
      text,
      id: String(el.properties?.id ?? ''),
    });
  });
  return headings;
}

/** Collects the embed keys of questions referenced by a lesson body. */
export function collectQuestionKeys(root: Node): string[] {
  const keys: string[] = [];
  visit(root, (node) => {
    const el = node as HeadingNode;
    if (el.type === 'element' && el.tagName === 'question') {
      const key = String(el.properties?.embedKey ?? '');
      if (key) keys.push(key);
    }
  });
  return keys;
}
