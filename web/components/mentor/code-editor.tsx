'use client';

import { useEffect, useRef } from 'react';
import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react';

type MonacoEditor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

export interface Suggestion {
  /** Line the code goes on: fills it if blank, otherwise inserts a new line below it. */
  line: number;
  code: string;
}

export interface Highlight {
  line: number;
  note: string;
}

const syntax = (keyword: string, text: string, number: string, comment: string) => [
  { token: 'keyword', foreground: keyword },
  { token: 'string', foreground: text },
  { token: 'number', foreground: number },
  { token: 'comment', foreground: comment, fontStyle: 'italic' },
  { token: 'type', foreground: keyword },
];

/**
 * Monaco needs plain hex colours: keep these in step with globals.css. The code itself is
 * calm, so that the mentor's orange marks stand out.
 */
const defineThemes: BeforeMount = (monaco) => {
  monaco.editor.defineTheme('mentor-light', {
    base: 'vs',
    inherit: true,
    rules: syntax('8a3a00', '3f6b1f', '7a4b00', '7a736b'),
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#12100e',
      'editor.lineHighlightBorder': '#00000000',
      'editor.lineHighlightBackground': '#f6f4f2',
      'editorLineNumber.foreground': '#9a928a',
      'editorLineNumber.activeForeground': '#12100e',
      'editorCursor.foreground': '#e85d00',
      'editorBracketHighlight.foreground1': '#5b544d',
      'editorBracketHighlight.foreground2': '#8a3a00',
      'editorBracketHighlight.foreground3': '#7a736b',
    },
  });
  monaco.editor.defineTheme('mentor-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: syntax('ffc799', 'b5cf9e', 'e6c07a', '8a847d'),
    colors: {
      'editor.background': '#141414',
      'editor.foreground': '#f5f2ee',
      'editor.lineHighlightBorder': '#00000000',
      'editor.lineHighlightBackground': '#1f1e1d',
      'editorLineNumber.foreground': '#6b6660',
      'editorLineNumber.activeForeground': '#f5f2ee',
      'editorCursor.foreground': '#ff7a1a',
      'editorBracketHighlight.foreground1': '#cfc8c0',
      'editorBracketHighlight.foreground2': '#ffc799',
      'editorBracketHighlight.foreground3': '#a8a29b',
    },
  });
};

interface CodeEditorProps {
  /** A Monaco language ID. */
  language?: string;
  value: string;
  onChange: (value: string) => void;
  onCursorLine: (line: number) => void;
  suggestion: Suggestion | null;
  highlight: Highlight | null;
  onAcceptSuggestion: () => void;
  onDismissSuggestion: () => void;
  dark: boolean;
}

/** Works out where a suggested line goes and how it should be indented. */
function placeSuggestion(source: string, suggestion: Suggestion) {
  const lines = source.split('\n');
  const idx = Math.min(Math.max(suggestion.line, 1), lines.length) - 1;
  const target = lines[idx] ?? '';
  const replaceBlank = target.trim() === '';

  // Indent relative to the closest non-empty line at or above the insertion point.
  let ref = replaceBlank ? idx - 1 : idx;
  while (ref >= 0 && lines[ref].trim() === '') ref--;
  const refLine = ref >= 0 ? lines[ref] : '';
  let indent = refLine.match(/^\s*/)?.[0] ?? '';
  if (refLine.trimEnd().endsWith('{')) indent += '  ';

  const code = suggestion.code.replace(/\s+$/, '');
  const alreadyIndented = /^\s/.test(code);
  let text = alreadyIndented ? code : indent + code;
  if (!alreadyIndented && code.startsWith('}')) text = indent.slice(2) + code;

  return { lineNumber: idx + 1, replaceBlank, text };
}

/** The code with the suggested line in it. */
export function applySuggestion(source: string, suggestion: Suggestion): string {
  const lines = source.split('\n');
  const { lineNumber, replaceBlank, text } = placeSuggestion(source, suggestion);
  if (replaceBlank) lines[lineNumber - 1] = text;
  else lines.splice(lineNumber, 0, text);
  return lines.join('\n');
}

export function CodeEditor({
  language = 'javascript',
  value,
  onChange,
  onCursorLine,
  suggestion,
  highlight,
  onAcceptSuggestion,
  onDismissSuggestion,
  dark,
}: CodeEditorProps) {
  const editorRef = useRef<MonacoEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsRef = useRef<string[]>([]);
  const zoneRef = useRef<string | null>(null);
  const hasSuggestionKey = useRef<{ set: (v: boolean) => void } | null>(null);
  const callbacks = useRef({ onAcceptSuggestion, onDismissSuggestion });
  callbacks.current = { onAcceptSuggestion, onDismissSuggestion };

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    hasSuggestionKey.current = editor.createContextKey<boolean>('mentorHasSuggestion', false);
    editor.addCommand(
      monaco.KeyCode.Tab,
      () => callbacks.current.onAcceptSuggestion(),
      'mentorHasSuggestion'
    );
    editor.addCommand(
      monaco.KeyCode.Escape,
      () => callbacks.current.onDismissSuggestion(),
      'mentorHasSuggestion'
    );
    editor.onDidChangeCursorPosition((e) => onCursorLine(e.position.lineNumber));
    editor.focus();
  };

  // Render the ghost line and the highlighted line.
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const decorations: Parameters<MonacoEditor['deltaDecorations']>[1] = [];

    editor.changeViewZones((acc) => {
      if (zoneRef.current) acc.removeZone(zoneRef.current);
      zoneRef.current = null;
    });

    if (suggestion) {
      const { lineNumber, replaceBlank, text } = placeSuggestion(value, suggestion);
      if (replaceBlank) {
        // The blank line may hold whitespace. Put the ghost text after it, minus the
        // indentation the line already has, in its own decoration: Monaco drops `after`
        // text on a zero-width whole-line decoration.
        const endCol = editor.getModel()?.getLineMaxColumn(lineNumber) ?? 1;
        const ghost = text.slice(Math.min(endCol - 1, text.length - text.trimStart().length));
        decorations.push({
          range: new monaco.Range(lineNumber, 1, lineNumber, endCol),
          options: { isWholeLine: true, className: 'mentor-ghost-line' },
        });
        decorations.push({
          range: new monaco.Range(lineNumber, endCol, lineNumber, endCol),
          options: {
            after: { content: ghost + '   ⇥ Tab', inlineClassName: 'mentor-ghost-text' },
            showIfCollapsed: true,
          },
        });
      } else {
        const node = document.createElement('div');
        node.className = 'mentor-ghost-zone';
        node.style.lineHeight = `${editor.getOption(monaco.editor.EditorOption.lineHeight)}px`;
        node.textContent = text;
        const hint = document.createElement('span');
        hint.className = 'mentor-ghost-hint';
        hint.textContent = '   ⇥ Tab to insert · Esc to dismiss';
        node.appendChild(hint);
        editor.changeViewZones((acc) => {
          zoneRef.current = acc.addZone({
            afterLineNumber: lineNumber,
            heightInLines: 1,
            domNode: node,
          });
        });
      }
      editor.revealLineInCenterIfOutsideViewport(lineNumber);
    }

    if (highlight) {
      const line = Math.min(Math.max(highlight.line, 1), editor.getModel()?.getLineCount() ?? 1);
      decorations.push({
        range: new monaco.Range(line, 1, line, editor.getModel()?.getLineMaxColumn(line) ?? 1),
        options: {
          isWholeLine: true,
          className: 'mentor-highlight-line',
          glyphMarginClassName: 'mentor-highlight-glyph',
          hoverMessage: highlight.note ? { value: highlight.note } : undefined,
          after: highlight.note
            ? { content: `   ${highlight.note}`, inlineClassName: 'mentor-highlight-note' }
            : undefined,
        },
      });
      editor.revealLineInCenterIfOutsideViewport(line);
    }

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, decorations);
    hasSuggestionKey.current?.set(Boolean(suggestion));
  }, [suggestion, highlight, value]);

  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      theme={dark ? 'mentor-dark' : 'mentor-light'}
      beforeMount={defineThemes}
      onChange={(v) => onChange(v ?? '')}
      onMount={handleMount}
      options={{
        fontSize: 15,
        fontFamily: 'var(--font-commit-mono), ui-monospace, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        glyphMargin: true,
        // Wrapping keeps the mentor's notes visible at the end of long lines.
        wordWrap: 'on',
        overviewRulerLanes: 0,
        overviewRulerBorder: false,
        tabSize: 2,
        padding: { top: 16 },
        renderLineHighlight: 'line',
        automaticLayout: true,
      }}
    />
  );
}
