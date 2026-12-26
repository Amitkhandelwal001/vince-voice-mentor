import { NextResponse } from 'next/server';
import { isFromAgent, isRoomName } from '@/lib/agent-auth';
import { endCall } from '@/lib/credits';

const REASONS = ['HUNG_UP', 'ERROR'] as const;

/** Our agent calls this when a call is over. */
export async function POST(request: Request) {
  if (!isFromAgent(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { roomName, reason } = (await request.json().catch(() => null)) ?? {};
  if (!isRoomName(roomName) || !REASONS.includes(reason)) {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  await endCall(roomName, reason);
  return new NextResponse(null, { status: 204 });
}
