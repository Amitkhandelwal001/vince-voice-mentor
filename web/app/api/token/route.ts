import { NextResponse } from 'next/server';
import { AccessToken, RoomAgentDispatch, RoomConfiguration, TrackSource } from 'livekit-server-sdk';
import { randomUUID } from 'node:crypto';
import { getUserId } from '@/lib/auth';
import { getBalance } from '@/lib/credits';
import { ensureUser } from '@/lib/users';

const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Gives a signed-in user a token for a new room, with our agent in it. The request
 * body is ignored on purpose: the server alone decides the room, the identity and the
 * agent, so a changed browser can't ask for anything else.
 */
export async function POST() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in first' }, { status: 401, headers: NO_STORE });
  }

  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, AGENT_NAME } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    console.error('Voice is off: LIVEKIT_URL, LIVEKIT_API_KEY or LIVEKIT_API_SECRET is not set');
    return NextResponse.json(
      { error: 'Voice is not available' },
      { status: 503, headers: NO_STORE }
    );
  }

  // The agent checks again when the call starts, so an old token can't be used to talk
  // for free. This check only saves a call that would end at once.
  await ensureUser(userId);
  if ((await getBalance(userId)) < 1) {
    return NextResponse.json({ error: 'No minutes left' }, { status: 402, headers: NO_STORE });
  }

  const roomName = `practice_${randomUUID()}`;
  const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    // The agent charges the user with this identity.
    identity: userId,
    ttl: '15m',
  });
  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: true,
    canSubscribe: true,
  });
  token.roomConfig = new RoomConfiguration({
    agents: [new RoomAgentDispatch({ agentName: AGENT_NAME || 'mentor' })],
  });

  return NextResponse.json(
    { serverUrl: LIVEKIT_URL, participantToken: await token.toJwt() },
    { headers: NO_STORE }
  );
}
