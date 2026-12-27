import { MAX_REVIEW_CHARS } from '../limits.ts';
import type { RunSummary } from '../runner.ts';

/**
 * What the browser and /api/chat say to each other. Both sides use this file, and the
 * server trusts nothing that it hasn't checked here.
 */
export const CHAT_LIMITS = {
  /** Older messages are left out: the editor holds what matters. */
  messages: 20,
  messageChars: 4000,
  codeChars: MAX_REVIEW_CHARS,
  lineChars: 100,
  reviewChars: 6000,
} as const;

export interface ChatMessage {
  role: 'student' | 'mentor';
  text: string;
  /** The line of code that the mentor suggested with this answer. */
  line?: string;
}

/** A test run as the mentor sees it, on a call and in the chat. */
export interface CompactRun {
  passed: number;
  total: number;
  fatalError?: string;
  failures: { input: string; expected: string; actual: string; error?: string }[];
}

/** Enough to talk about. */
const MAX_FAILURES = 3;

export function compactRun(run: RunSummary | null): CompactRun | null {
  if (!run) return null;
  return {
    passed: run.passed,
    total: run.total,
    fatalError: run.fatalError,
    failures: run.results
      .filter((r) => !r.passed)
      .slice(0, MAX_FAILURES)
      .map(({ input, expected, actual, error }) => ({ input, expected, actual, error })),
  };
}

interface EditorBase {
  code: string;
  cursorLine: number;
  lastRun: CompactRun | null;
}
/** What the student is looking at: a practice problem, or their own code. */
export type EditorForChat =
  | (EditorBase & { kind: 'problem'; problemId: string })
  | (EditorBase & { kind: 'own'; language: string; review: string });

export interface ChatRequest {
  messages: ChatMessage[];
  editor: EditorForChat;
}

/** The answer comes as one JSON object per line. */
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'highlight'; line: number; note: string }
  | { type: 'suggest'; line: number; code: string }
  | { type: 'open'; problemId: string }
  /** The answer broke off. What came before it is still good. */
  | { type: 'error' };

export type ChatError =
  | 'signed-out'
  | 'invalid'
  | 'secret'
  | 'limit'
  | 'site-limit'
  | 'unavailable'
  | 'failed';

type Fields = Record<string, unknown>;
const isObject = (v: unknown): v is Fields =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const clip = (v: unknown, max: number) => String(v ?? '').slice(0, max);
const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);

function parseRun(value: unknown): CompactRun | null {
  if (!isObject(value)) return null;
  return {
    passed: count(value.passed),
    total: count(value.total),
    ...(value.fatalError ? { fatalError: clip(value.fatalError, 300) } : {}),
    failures: (Array.isArray(value.failures) ? value.failures : [])
      .filter(isObject)
      .slice(0, MAX_FAILURES)
      .map((f) => ({
        input: clip(f.input, 300),
        expected: clip(f.expected, 300),
        actual: clip(f.actual, 300),
        ...(f.error ? { error: clip(f.error, 300) } : {}),
      })),
  };
}

function parseEditor(value: unknown): EditorForChat | null {
  if (!isObject(value) || !isText(value.code, CHAT_LIMITS.codeChars)) return null;
  const base = {
    code: value.code,
    cursorLine: Math.max(1, count(value.cursorLine)),
    lastRun: parseRun(value.lastRun),
  };
  if (value.kind === 'problem' && isText(value.problemId, 60)) {
    return { ...base, kind: 'problem', problemId: value.problemId };
  }
  if (value.kind === 'own' && isText(value.language, 40)) {
    const review = clip(value.review, CHAT_LIMITS.reviewChars);
    return { ...base, kind: 'own', language: value.language, review };
  }
  return null;
}

/** Cuts a chat to the limits, for the browser to send. */
export const toChatRequest = (messages: ChatMessage[], editor: EditorForChat): ChatRequest => ({
  messages: messages.slice(-CHAT_LIMITS.messages).map(({ role, text, line }) => ({
    role,
    text: text.slice(0, CHAT_LIMITS.messageChars),
    line,
  })),
  editor,
});

/** Returns null for anything that our own page wouldn't send. */
export function parseChatRequest(body: unknown): ChatRequest | null {
  if (!isObject(body) || !Array.isArray(body.messages)) return null;
  if (body.messages.length > CHAT_LIMITS.messages) return null;
  const editor = parseEditor(body.editor);
  const messages: ChatMessage[] = [];
  for (const m of body.messages) {
    if (!isObject(m) || !isText(m.text, CHAT_LIMITS.messageChars) || !m.text.trim()) return null;
    if (m.role !== 'student' && m.role !== 'mentor') return null;
    const line = m.role === 'mentor' && m.line ? clip(m.line, CHAT_LIMITS.lineChars) : '';
    messages.push({ role: m.role, text: m.text, ...(line && { line }) });
  }
  if (!editor || messages.at(-1)?.role !== 'student') return null;
  return { messages, editor };
}

const encoder = new TextEncoder();
export const encodeEvent = (event: ChatEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

/** Reads the events from an answer, wherever the network happens to cut it. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.pipeThrough(new TextDecoderStream() as never).getReader();
  let rest = '';
  try {
    for (;;) {
      const { done, value } = (await reader.read()) as { done: boolean; value?: string };
      if (done) break;
      const lines = (rest + value).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) if (line) yield JSON.parse(line);
    }
    if (rest) yield JSON.parse(rest);
  } finally {
    // Stops the download if the reader of these events has stopped.
    await reader.cancel().catch(() => {});
  }
}
