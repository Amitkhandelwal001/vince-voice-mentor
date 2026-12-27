'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { PhoneIcon } from '@phosphor-icons/react/dist/ssr';
import { preloadCalls, useCall } from '@/components/call/call-provider';
import { ChatPanel } from '@/components/chat/chat-panel';
import { BrandMark } from '@/components/site/brand-mark';
import { Button } from '@/components/ui/button';
import type { ChatEntry, ChatHost } from '@/hooks/useMentorChat';
import { APP_NAME } from '@/lib/brand';
import type { ChatMessage } from '@/lib/mentor/protocol';

const THINGS_TO_SAY = ['Where do I start?', 'Why is this test failing?', 'Just tell me the line.'];

const CALL_MESSAGES_KEPT = 10;

/** The page itself comes first. A call is seldom the first thing that a student does. */
const PRELOAD_AFTER_MS = 2000;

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

type CallProblem = 'microphone' | 'connection' | 'absent';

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
  const { connected, parts, prepare, start, end } = useCall();
  const [calling, setCalling] = useState(false);
  const [problem, setProblem] = useState<CallProblem | null>(null);

  const canCall = voiceReady && balance >= 1;
  useEffect(() => {
    if (!canCall) return;
    const timer = setTimeout(preloadCalls, PRELOAD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [canCall]);

  const onAbsent = useCallback(() => setProblem('absent'), []);
  // Kept after the call, so that the chat can go on from there.
  const lastCall = useRef<ChatMessage[]>([]);
  const onTranscript = useCallback((transcript: ChatEntry[]) => {
    lastCall.current = transcript.filter((m) => m.text.trim()).slice(-CALL_MESSAGES_KEPT);
  }, []);

  const call = async ({ typing = false } = {}) => {
    setCalling(true);
    setProblem(null);
    // While the browser asks for the microphone. If it fails, `start` tries again and tells.
    prepare().catch(() => {});
    try {
      if (!typing && !(await canUseMicrophone())) {
        setProblem('microphone');
        return;
      }
      await start(typing ? { tracks: { microphone: { enabled: false } } } : undefined);
    } catch (error) {
      console.error(error);
      setProblem('connection');
      // Never stay on a half-started call: it would use up minutes.
      await end();
      onCallFailed();
    } finally {
      setCalling(false);
    }
  };

  const screen =
    balance >= 1 ? (
      <BeforeCall
        voiceReady={voiceReady}
        balance={balance}
        calling={calling}
        problem={problem}
        thingsToSay={thingsToSay}
        onCall={call}
      />
    ) : chat ? (
      <ChatPanel host={chat} callBefore={lastCall.current} />
    ) : (
      <NoMinutes withoutCalls={withoutCalls} />
    );

  return (
    <>
      {/* Stays in place from the first call on, so that it misses nothing. */}
      {parts && (
        <parts.live.CallPanel
          session={parts.session}
          onAbsent={onAbsent}
          onTranscript={onTranscript}
        />
      )}
      {!connected && screen}
    </>
  );
});

function NoMinutes({ withoutCalls }: { withoutCalls: string }) {
  return (
    <div className="flex h-full flex-col justify-center gap-6 overflow-y-auto p-6">
      <BrandMark level={0} className="h-10 self-start" />
      <div className="space-y-2">
        <h2 className="font-display text-2xl leading-tight font-bold">There are no minutes left</h2>
        <p className="text-muted-foreground max-w-prose text-sm leading-6">
          {APP_NAME} can’t take calls right now. {withoutCalls}
        </p>
      </div>
    </div>
  );
}

interface BeforeCallProps {
  voiceReady: boolean;
  balance: number;
  calling: boolean;
  problem: CallProblem | null;
  thingsToSay: string[];
  onCall: (options?: { typing?: boolean }) => Promise<void>;
}

function BeforeCall({
  voiceReady,
  balance,
  calling,
  problem,
  thingsToSay,
  onCall,
}: BeforeCallProps) {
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
            onClick={() => void onCall()}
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
                Your browser is blocking the microphone, so {APP_NAME} can’t hear you. Allow it for
                this site and call again. No minutes were used.
              </p>
              <Button
                variant="outline"
                className="w-full"
                disabled={calling}
                onClick={() => void onCall({ typing: true })}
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
