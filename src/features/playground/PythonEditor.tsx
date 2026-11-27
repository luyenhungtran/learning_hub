import * as React from 'react';
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  rectangularSelection,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  HighlightStyle,
  bracketMatching,
  foldGutter,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { tags } from '@lezer/highlight';

const pythonHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.moduleKeyword], color: 'hsl(var(--hl-keyword))' },
  { tag: [tags.string, tags.special(tags.string)], color: 'hsl(var(--hl-string))' },
  { tag: [tags.number, tags.bool, tags.null], color: 'hsl(var(--hl-number))' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'hsl(var(--hl-comment))', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'hsl(var(--hl-function))' },
  { tag: [tags.className, tags.typeName, tags.standard(tags.name)], color: 'hsl(var(--hl-type))' },
  { tag: [tags.variableName, tags.propertyName, tags.attributeName], color: 'hsl(var(--hl-variable))' },
  { tag: [tags.operator, tags.punctuation, tags.bracket], color: 'hsl(var(--code-fg))' },
]);

const editorTheme = EditorView.theme({
  '&': {
    backgroundColor: 'hsl(var(--code-bg))',
    color: 'hsl(var(--code-fg))',
    fontSize: '13px',
  },
  '.cm-scroller': {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    lineHeight: '1.6',
    maxHeight: '440px',
    overflow: 'auto',
  },
  '.cm-content': {
    padding: '10px 0',
    minHeight: '140px',
    caretColor: 'hsl(var(--foreground))',
  },
  '.cm-gutters': {
    backgroundColor: 'hsl(var(--code-bg))',
    color: 'hsl(var(--muted-foreground))',
    border: 'none',
    paddingLeft: '4px',
  },
  '.cm-activeLine': { backgroundColor: 'hsl(var(--muted) / 0.35)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent' },
  '.cm-cursor': { borderLeftColor: 'hsl(var(--foreground))' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'hsl(var(--primary) / 0.22)',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-foldGutter': { width: '12px' },
});

export interface PythonEditorProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}

/**
 * Small CodeMirror 6 wrapper: Python highlighting, line numbers, auto-indent,
 * bracket matching, history and a theme driven by the app's CSS variables.
 */
export function PythonEditor({ value, onChange, ariaLabel = 'Python code' }: PythonEditorProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const viewRef = React.useRef<EditorView | null>(null);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        rectangularSelection(),
        crosshairCursor(),
        history(),
        bracketMatching(),
        indentOnInput(),
        python(),
        syntaxHighlighting(pythonHighlightStyle),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
        }),
        EditorView.contentAttributes.of({
          'aria-label': ariaLabel,
          spellcheck: 'false',
          autocapitalize: 'off',
          autocomplete: 'off',
        }),
        editorTheme,
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The editor is created once; subsequent values are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: value },
    });
  }, [value]);

  return <div ref={hostRef} className="python-editor overflow-hidden" />;
}
