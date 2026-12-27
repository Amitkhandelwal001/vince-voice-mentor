'use client';

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { SessionConnectOptions, UseSessionReturn } from '@livekit/components-react';
import type { EditorSnapshot, MentorHandlers } from '@/hooks/useMentorBridge';

/**
 * LiveKit's library is almost half of a page, and nobody without minutes needs it. So nothing
 * outside live.ts may import it, except for types.
 */
type Live = typeof import('@/components/call/live');
const importLive = () => import('@/components/call/live');

interface Call {
  /** True while the student is on a call. */
  connected: boolean;
  /** LiveKit's part of the page, once it has been needed. */
  parts: { live: Live; session: UseSessionReturn } | null;
  /** Gets LiveKit ready. Calling it before `start` saves time. */
  prepare: () => Promise<void>;
  /** Resolves when the mentor has joined. */
  start: (options?: SessionConnectOptions) => Promise<void>;
  end: () => Promise<void>;
  /** Tells the mentor what happened on the page. Does nothing without a call. */
  sendEvent: (event: Record<string, unknown>) => void;
}

const CallContext = createContext<Call | null>(null);

export function useCall(): Call {
  const call = useContext(CallContext);
  if (!call) throw new Error('useCall needs a CallProvider around it');
  return call;
}

/** Downloads LiveKit without starting anything, so that the first call doesn't wait for it. */
export const preloadCalls = () => void importLive().catch(() => {});

/** Everything a page needs for calls. Leaving the page ends the call. */
export function CallProvider({ children }: { children: ReactNode }) {
  const [live, setLive] = useState<Live | null>(null);
  const [session, setSession] = useState<UseSessionReturn | null>(null);
  const latest = useRef<UseSessionReturn | null>(null);
  const onReady = useRef(() => {});
  const preparing = useRef<Promise<void> | null>(null);

  const onSession = useCallback((now: UseSessionReturn) => {
    latest.current = now;
    setSession(now);
    onReady.current();
  }, []);

  const prepare = useCallback(() => {
    preparing.current ??= importLive()
      .then((parts) => {
        const ready = new Promise<void>((resolve) => (onReady.current = resolve));
        setLive(parts);
        return ready;
      })
      .catch((error) => {
        preparing.current = null;
        throw error;
      });
    return preparing.current;
  }, []);

  const start = useCallback(
    async (options?: SessionConnectOptions) => {
      await prepare();
      await latest.current?.start(options);
    },
    [prepare]
  );

  const end = useCallback(async () => latest.current?.end(), []);

  const sendEvent = useCallback(
    (event: Record<string, unknown>) => {
      if (live && latest.current) live.sendMentorEvent(latest.current.room, event);
    },
    [live]
  );

  const call = useMemo<Call>(
    () => ({
      connected: session?.isConnected ?? false,
      parts: live && session && { live, session },
      prepare,
      start,
      end,
      sendEvent,
    }),
    [live, session, prepare, start, end, sendEvent]
  );

  return (
    <CallContext.Provider value={call}>
      {children}
      {live && <live.LiveSession onChange={onSession} />}
    </CallContext.Provider>
  );
}

interface MentorBridgeProps {
  snapshot: EditorSnapshot;
  handlers: MentorHandlers;
}

/** Connects the editor to the mentor during calls. Shows nothing. */
export function MentorBridge(props: MentorBridgeProps) {
  const { parts } = useCall();
  return parts && <parts.live.LiveBridge session={parts.session} {...props} />;
}
