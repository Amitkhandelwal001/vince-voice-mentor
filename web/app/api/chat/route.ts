import { NextResponse } from 'next/server';
import { getUserId } from '@/lib/auth';
import { countUse } from '@/lib/daily-limit';
import { CHAT_MESSAGES_PER_DAY } from '@/lib/limits';
import { answer, explainFailure } from '@/lib/mentor/chat';
import {
  type ChatError,
  type ChatEvent,
  encodeEvent,
  parseChatRequest,
} from '@/lib/mentor/protocol';
import { PROBLEMS } from '@/lib/problems';
import { findSecrets } from '@/lib/secrets';
import { isChatReady } from '@/lib/services';

export const maxDuration = 60;

const refuse = (error: ChatError, status: number) => NextResponse.json({ error }, { status });

/** The text chat with the mentor, for when the voice minutes are used up. */
export async function POST(request: Request) {
  const userId = await getUserId();
  if (!userId) return refuse('signed-out', 401);
  if (!isChatReady()) return refuse('unavailable', 503);

  const chat = parseChatRequest(await request.json().catch(() => null));
  if (!chat) return refuse('invalid', 400);
  const { editor, messages } = chat;
  if (editor.kind === 'problem' && !PROBLEMS.some((p) => p.id === editor.problemId)) {
    return refuse('invalid', 400);
  }
  const written = [editor.code, ...messages.map((m) => m.text)].join('\n');
  if (findSecrets(written).some((s) => s.certain)) return refuse('secret', 422);

  const use = await countUse(userId, 'CHAT', CHAT_MESSAGES_PER_DAY);
  if (typeof use === 'string') return refuse(use, 429);

  const events = answer(chat, userId, request.signal);
  let first: IteratorResult<ChatEvent>;
  try {
    // Wait for the first piece, so that a wrong key or a full quota gets a real error.
    first = await events.next();
  } catch (error) {
    // Stopping early doesn't make it free: OpenAI has read the question by then.
    if (request.signal.aborted) return new NextResponse(null, { status: 499 });
    const { ours, free, text } = explainFailure(error);
    if (free) await use.undo();
    console.error('Chat failed:', text);
    return refuse(ours ? 'unavailable' : 'failed', ours ? 503 : 502);
  }

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (!first.done) controller.enqueue(encodeEvent(first.value));
        for await (const event of events) controller.enqueue(encodeEvent(event));
        controller.close();
      } catch (error) {
        // The student closed the page or pressed stop: there is nobody left to tell.
        if (request.signal.aborted) return;
        console.error('Chat broke off:', explainFailure(error).text);
        controller.enqueue(encodeEvent({ type: 'error' }));
        controller.close();
      }
    },
  });
  return new NextResponse(body, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
