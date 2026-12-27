import { createHash } from 'node:crypto';
import OpenAI, { APIError } from 'openai';
import type { ResponseInputItem, ResponseOutputItem } from 'openai/resources/responses/responses';
import 'server-only';
import { describeEditor } from '@/lib/mentor/context';
import { createGuard, givenLines, mayGiveLine } from '@/lib/mentor/guard';
import { CHAT_INSTRUCTIONS } from '@/lib/mentor/instructions';
import notes from '@/lib/mentor/notes.json';
import type { ChatEvent, ChatRequest } from '@/lib/mentor/protocol';
import { runTool, toolsFor } from '@/lib/mentor/tools';

const MODEL = process.env.OPENAI_MODEL || 'gpt-6-luna';
/** Models since GPT-5 think before they answer. A little is enough here, and keeps it quick. */
const THINKS = /gpt-([5-9]|\d\d)|\bo\d/.test(MODEL);
/** An answer, plus a second and third go after using tools. */
const MAX_ROUNDS = 3;

let client: OpenAI | undefined;
/** Reads OPENAI_API_KEY itself, and OPENAI_BASE_URL for a compatible service. */
const openai = () => (client ??= new OpenAI({ timeout: 45_000, maxRetries: 1 }));

interface Failure {
  /** The key, the model or the credit is the problem, so trying again wouldn't help. */
  ours: boolean;
  /** OpenAI refused the question, so it cost nothing. */
  free: boolean;
  /** For the log: never the student's words or code. */
  text: string;
}

export function explainFailure(error: unknown): Failure {
  if (error instanceof APIError) {
    return {
      ours: [401, 403, 404, 429].includes(error.status ?? 0),
      free: error.status !== undefined,
      text: `OpenAI: ${error.status ?? 'no answer'} ${error.code ?? ''}`,
    };
  }
  return { ours: false, free: false, text: error instanceof Error ? error.name : 'unknown' };
}

/**
 * Answers the student's last message, piece by piece. Throws if the model can't be
 * reached. Nothing is stored: not here, and with `store: false` not at OpenAI either.
 */
export async function* answer(
  { messages, editor }: ChatRequest,
  userId: string,
  signal: AbortSignal
): AsyncGenerator<ChatEvent> {
  const guard = createGuard(editor.code, mayGiveLine(messages, editor.code));
  const input: ResponseInputItem[] = messages.map(({ role, text }) => ({
    role: role === 'student' ? ('user' as const) : ('assistant' as const),
    content: text,
  }));
  // Just before the last message, so the model sees the editor as it is now, and the part
  // before it stays the same for OpenAI's cache.
  input.splice(-1, 0, {
    role: 'developer',
    content: describeEditor(editor, notes, {
      given: givenLines(messages),
      mayGive: guard.mayGiveLine,
    }),
  });

  let hasText = false;
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const stream = await openai().responses.create(
      {
        model: MODEL,
        instructions: CHAT_INSTRUCTIONS,
        input,
        tools: toolsFor(editor, guard.mayGiveLine),
        // The last round must end in words.
        tool_choice: round === MAX_ROUNDS ? 'none' : 'auto',
        max_output_tokens: 2000,
        ...(THINKS && {
          reasoning: { effort: 'low' as const },
          include: ['reasoning.encrypted_content' as const],
        }),
        store: false,
        stream: true,
        // Lets OpenAI tell us about abuse by one user, without knowing who it is.
        safety_identifier: createHash('sha256').update(userId).digest('hex'),
      },
      { signal }
    );

    let output: ResponseOutputItem[] = [];
    // A second part starts a new paragraph.
    if (hasText) yield { type: 'text', text: '\n\n' };
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta' || event.type === 'response.refusal.delta') {
        const text = guard.push(event.delta);
        if (text) yield { type: 'text', text };
        hasText ||= Boolean(text);
        // Leaving the loop also stops the model.
        if (guard.stopped) return;
      } else if (event.type === 'response.completed' || event.type === 'response.incomplete') {
        output = event.response.output;
      } else if (event.type === 'response.failed' || event.type === 'error') {
        throw new Error('The model stopped with an error');
      }
    }

    const last = guard.end();
    if (last) yield { type: 'text', text: last };
    hasText ||= Boolean(last);
    if (guard.stopped) return;

    const calls = output.filter((item) => item.type === 'function_call');
    if (calls.length === 0) break;
    // Its reasoning goes back too: that is how it knows why it used the tools.
    for (const item of output) {
      if (item.type === 'reasoning' || item.type === 'message' || item.type === 'function_call') {
        input.push(item);
      }
    }
    for (const call of calls) {
      const result = runTool(call.name, call.arguments, editor, guard);
      if (result.event) yield result.event;
      input.push({ type: 'function_call_output', call_id: call.call_id, output: result.output });
    }
  }
  if (!hasText) throw new Error('The model answered without words');
}
