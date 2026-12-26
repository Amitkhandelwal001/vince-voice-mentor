'use client';

import type { ReactNode } from 'react';
import { TokenSource } from 'livekit-client';
import {
  RoomAudioRenderer,
  SessionProvider,
  useSession,
  useStartAudio,
} from '@livekit/components-react';
import { Button } from '@/components/ui/button';

// The server decides the room, the identity and the agent (see app/api/token/route.ts).
const TOKEN_SOURCE = TokenSource.endpoint('/api/token');

// On LiveKit's free plan the agent sleeps when nobody calls, and needs up to 20 seconds to
// wake up. The SDK gives up after 20.
const AGENT_WAIT_MS = 45_000;

/** Everything a page needs for calls. Leaving the page ends the call. */
export function CallProvider({ children }: { children: ReactNode }) {
  const session = useSession(TOKEN_SOURCE, { agentConnectTimeoutMilliseconds: AGENT_WAIT_MS });
  // Some browsers play no sound until the visitor has clicked for it.
  const { mergedProps, canPlayAudio } = useStartAudio({ room: session.room, props: {} });

  return (
    <SessionProvider session={session}>
      {children}
      <RoomAudioRenderer />
      {session.isConnected && !canPlayAudio && (
        <Button
          {...mergedProps}
          style={undefined}
          className="fixed right-6 bottom-6 z-50 shadow-lg"
        >
          Turn on the sound
        </Button>
      )}
    </SessionProvider>
  );
}
