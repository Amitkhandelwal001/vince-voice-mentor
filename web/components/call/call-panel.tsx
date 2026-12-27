'use client';

import { useEffect, useMemo } from 'react';
import { ConnectionState } from 'livekit-client';
import {
  SessionProvider,
  type UseSessionReturn,
  useAgent,
  useConnectionState,
  useSessionMessages,
  useVoiceAssistant,
} from '@livekit/components-react';
import { CallControls } from '@/components/call/call-controls';
import { VoiceBars } from '@/components/call/voice-bars';
import { Conversation } from '@/components/chat/conversation';
import { MessageList } from '@/components/chat/message-list';
import type { ChatEntry } from '@/hooks/useMentorChat';

const STATE_LABEL: Record<string, string> = {
  connecting: 'Joining the call…',
  initializing: 'Joining the call…',
  listening: 'Listening',
  thinking: 'Thinking…',
  speaking: 'Speaking',
  idle: 'Listening',
  disconnected: 'Not on the call yet',
};

interface CallPanelProps {
  session: UseSessionReturn;
  /** The mentor couldn't join, or left because of an error. The call ends. */
  onAbsent: () => void;
  /** What has been said so far on this call. */
  onTranscript: (transcript: ChatEntry[]) => void;
}

/** The call itself. It is there before and after a call too, but shows nothing then. */
export function CallPanel(props: CallPanelProps) {
  return (
    <SessionProvider session={props.session}>
      <Panel {...props} />
    </SessionProvider>
  );
}

function Panel({ session, onAbsent, onTranscript }: CallPanelProps) {
  const { messages } = useSessionMessages(session);
  const { state, audioTrack } = useVoiceAssistant();

  // `session` comes by way of the page, one step later than what the hooks here know. Without
  // this, the end of every call would look as if the mentor had vanished and said nothing.
  const over = useConnectionState(session.room) === ConnectionState.Disconnected;
  const onCall = session.isConnected && !over;

  const agent = useAgent();
  const absent = onCall && agent.state === 'failed';
  const { end } = session;
  useEffect(() => {
    if (!absent) return;
    onAbsent();
    void end();
  }, [absent, end, onAbsent]);

  const transcript = useMemo<ChatEntry[]>(
    () =>
      messages.map((m) => ({
        id: m.id,
        role: m.from?.isLocal ? 'student' : 'mentor',
        text: m.message,
      })),
    [messages]
  );
  useEffect(() => {
    if (onCall && transcript.length > 0) onTranscript(transcript);
  }, [onCall, transcript, onTranscript]);

  if (!session.isConnected) return null;
  return (
    <Conversation
      status={STATE_LABEL[state] ?? state}
      live
      mark={<VoiceBars state={state} audioTrack={audioTrack} />}
      controls={<CallControls onEnd={() => void end()} />}
    >
      <MessageList label="Transcript" messages={transcript} thinking={state === 'thinking'} />
    </Conversation>
  );
}
