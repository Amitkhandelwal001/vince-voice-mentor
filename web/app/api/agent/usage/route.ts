import { NextResponse } from 'next/server';
import { isFromAgent, isRoomName } from '@/lib/agent-auth';
import { ChargeError, chargeMinute } from '@/lib/credits';
import { isChatReady } from '@/lib/services';

/** Our agent calls this at the start of every minute. The answer is continue or stop. */
export async function POST(request: Request) {
  if (!isFromAgent(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const { userId, roomName, minute } = body ?? {};
  if (
    typeof userId !== 'string' ||
    !userId ||
    !isRoomName(roomName) ||
    !Number.isInteger(minute) ||
    minute < 1
  ) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  try {
    // `chat` lets the voice mentor say where the student can go on.
    const answer = await chargeMinute(userId, roomName, minute);
    return NextResponse.json({ ...answer, chat: isChatReady() });
  } catch (error) {
    // The agent must not retry these: they would fail again.
    if (error instanceof ChargeError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
