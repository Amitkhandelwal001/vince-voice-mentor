'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  useAgent,
  useSessionContext,
  useSessionMessages,
  useVoiceAssistant,
} from '@livekit/components-react';
import { PhoneIcon } from '@phosphor-icons/react/dist/ssr';
import { CallControls } from '@/components/call/call-controls';
import { VoiceBars } from '@/components/call/voice-bars';
import { ChatPanel } from '@/components/chat/chat-panel';
import { Conversation } from '@/components/chat/conversation';
import { MessageList } from '@/components/chat/message-list';
import { BrandMark } from '@/components/site/brand-mark';
import { Button } from '@/components/ui/button';
import type { ChatEntry, ChatHost } from '@/hooks/useMentorChat';
import { APP_NAME } from '@/lib/brand';
import type { ChatMessage } from '@/lib/mentor/protocol';

const STATE_LABEL: Record<string, string> = {
  connecting: 'Joining the call…',
  initializing: 'Joining the call…',
  listening: 'Listening',
  thinking: 'Thinking…',
  speaking: 'Speaking',
  idle: 'Listening',
  disconnected: 'Not on the call yet',
};

const THINGS_TO_SAY = ['Where do I start?', 'Why is this test failing?', 'Just tell me the line.'];

const CALL_MESSAGES_KEPT = 10;

const VOICE_OFF_MESSAGE =
  process.env.NODE_ENV === 'production'
    ? 'Voice isn’t available right now. You can still write code and run the tests.'
    : 'Voice needs LiveKit keys. Add them to web/.env.local and agent/.env.local, then restart both. The editor and tests work without them.';

/** Asks for the microphone before a call, because a call costs minutes from its start. */
async function canUseMicrophone(): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch {
    return false;
  }
}

interface MentorPanelProps {
  voiceReady: boolean;
  /** Minutes of voice left. */
  balance: number;
  onCallFailed: () => void;
  thingsToSay?: string[];
  /** The text chat for when no minutes are left, or null if there is none. */
  chat: ChatHost | null;
  /** What still works on this page without calls and chat. */
  withoutCalls?: string;
}

export const MentorPanel = memo(function MentorPanel({
  voiceReady,
  balance,
  onCallFailed,
  chat,
  thingsToSay = THINGS_TO_SAY,
  withoutCalls = 'Your code is saved, and you can keep solving problems and running the tests.',
}: MentorPanelProps) {
  const session = useSessionContext();
  const { messages } = useSessionMessages(session);
  const { state, audioTrack } = useVoiceAssistant();
  const [calling, setCalling] = useState(false);
  const [problem, setProblem] = useState<'microphone' | 'connection' | 'absent' | null>(null);

  // The mentor couldn't join, or left because of an error.
  const agent = useAgent();
  const absent = session.isConnected && agent.state === 'failed';
  const { end } = session;
  useEffect(() => {
    if (!absent) return;
    setProblem('absent');
    void end();
  }, [absent, end]);

  const transcript = useMemo<ChatEntry[]>(
    () =>
      messages.map((m) => ({
        id: m.id,
        role: m.from?.isLocal ? 'student' : 'mentor',
        text: m.message,
      })),
    [messages]
  );
  // Kept after the call, so that the chat can go on from there.
  const lastCall = useRef<ChatMessage[]>([]);
  useEffect(() => {
    if (!session.isConnected || transcript.length === 0) return;
    lastCall.current = transcript.filter((m) => m.text.trim()).slice(-CALL_MESSAGES_KEPT);
  }, [session.isConnected, transcript]);

  const call = async ({ typing = false } = {}) => {
    setCalling(true);
    setProblem(null);
    try {
      if (!typing && !(await canUseMicrophone())) {
        setProblem('microphone');
        return;
      }
      await session.start(typing ? { tracks: { microphone: { enabled: false } } } : undefined);
    } catch (error) {
      console.error(error);
      setProblem('connection');
      // Never stay on a half-started call: it would use up minutes.
      await session.end();
      onCallFailed();
    } finally {
      setCalling(false);
    }
  };

  if (!session.isConnected && balance < 1) {
    if (chat) return <ChatPanel host={chat} callBefore={lastCall.current} />;
    return (
      <div className="flex h-full flex-col justify-center gap-6 overflow-y-auto p-6">
        <BrandMark level={0} className="h-10 self-start" />
        <div className="space-y-2">
          <h2 className="font-display text-2xl leading-tight font-bold">
            You’ve used all your minutes
          </h2>
          <p className="text-muted-foreground max-w-prose text-sm leading-6">
            {APP_NAME} can’t take calls until you have more. {withoutCalls}
          </p>
        </div>
      </div>
    );
  }

  if (!session.isConnected) {
    return (
      <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
        <div className="bg-voice text-voice-foreground space-y-5 rounded-lg p-5">
          <BrandMark tone="current" className="h-9" />
          <div className="space-y-2">
            <h2 className="font-display text-2xl leading-tight font-bold">Talk it through</h2>
            <p className="text-voice-quiet max-w-prose text-sm leading-6">
              {APP_NAME} can see your code and your last test run. Ask out loud, and interrupt
              whenever you like.
            </p>
          </div>

          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full bg-black text-white hover:bg-black/85"
              disabled={!voiceReady || calling}
              onClick={() => void call()}
            >
              <PhoneIcon weight="fill" /> {calling ? 'Calling…' : `Call ${APP_NAME}`}
            </Button>
            <p className="text-voice-quiet text-xs leading-5">
              {voiceReady
                ? `You have ${balance} ${balance === 1 ? 'minute' : 'minutes'}. A minute counts as soon as it starts.`
                : VOICE_OFF_MESSAGE}
            </p>
          </div>
        </div>
        {problem && (
          <div className="space-y-3 px-1">
            {problem === 'connection' && (
              <p role="alert" className="text-fail text-xs leading-5">
                The call didn’t connect. Check your internet connection and try again.
              </p>
            )}
            {problem === 'absent' && (
              <p role="alert" className="text-fail text-xs leading-5">
                {APP_NAME} couldn’t join the call. Try again in a moment.
              </p>
            )}
            {problem === 'microphone' && (
              <div role="alert" className="space-y-3">
                <p className="text-fail text-xs leading-5">
                  Your browser is blocking the microphone, so {APP_NAME} can’t hear you. Allow it
                  for this site and call again. No minutes were used.
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={calling}
                  onClick={() => void call({ typing: true })}
                >
                  Type to {APP_NAME} instead
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2 px-1 text-sm">
          <h3 className="font-semibold">Things you can say</h3>
          <ul className="text-muted-foreground space-y-1.5">
            {thingsToSay.map((line) => (
              <li key={line}>“{line}”</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <Conversation
      status={STATE_LABEL[state] ?? state}
      live
      mark={<VoiceBars state={state} audioTrack={audioTrack} />}
      controls={<CallControls onEnd={() => void session.end()} />}
    >
      <MessageList label="Transcript" messages={transcript} thinking={state === 'thinking'} />
    </Conversation>
  );
});
