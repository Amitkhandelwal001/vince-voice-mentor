'use client';

import { useEffect } from 'react';
import { TokenSource } from 'livekit-client';
import {
  RoomAudioRenderer,
  type UseSessionReturn,
  useAgent,
  useSession,
  useStartAudio,
} from '@livekit/components-react';
import { Button } from '@/components/ui/button';
import { type EditorSnapshot, type MentorHandlers, useMentorBridge } from '@/hooks/useMentorBridge';

// The server decides the room, the identity and the agent (see app/api/token/route.ts).
const TOKEN_SOURCE = TokenSource.endpoint('/api/token');

// On LiveKit's free plan the agent sleeps when nobody calls, and needs up to 20 seconds to
// wake up. The SDK gives up after 20.
const AGENT_WAIT_MS = 45_000;

/** Holds the connection and plays the mentor's voice. */
export function LiveSession({ onChange }: { onChange: (session: UseSessionReturn) => void }) {
  const session = useSession(TOKEN_SOURCE, { agentConnectTimeoutMilliseconds: AGENT_WAIT_MS });
  useEffect(() => onChange(session), [session, onChange]);
  // Some browsers play no sound until the visitor has clicked for it.
  const { mergedProps, canPlayAudio } = useStartAudio({ room: session.room, props: {} });

  return (
    <>
      <RoomAudioRenderer room={session.room} />
      {session.isConnected && !canPlayAudio && (
        <Button
          {...mergedProps}
          style={undefined}
          className="fixed right-6 bottom-6 z-50 shadow-lg"
        >
          Turn on the sound
        </Button>
      )}
    </>
  );
}

interface LiveBridgeProps {
  session: UseSessionReturn;
  snapshot: EditorSnapshot;
  handlers: MentorHandlers;
}

export function LiveBridge({ session, snapshot, handlers }: LiveBridgeProps) {
  const agent = useAgent(session);
  useMentorBridge(session.room, session.isConnected, agent.isConnected, snapshot, handlers);
  return null;
}
