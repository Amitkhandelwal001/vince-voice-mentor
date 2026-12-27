'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MAX_SAVED_CODE_CHARS } from '@/lib/limits';

export type SaveStatus = 'saved' | 'saving' | 'retrying' | 'too-long' | 'signed-out';

interface AttemptChange {
  code: string;
  run?: { passed: number; total: number };
  /** Stays true until it is saved, so a later failing run can't lose a solve. */
  solved?: boolean;
}

const TYPING_DELAY_MS = 800;
const RETRY_DELAY_MS = 5000;

function put(problemId: string, change: AttemptChange) {
  return fetch(`/api/attempts/${problemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(change),
    // Lets the request finish if the page is closed.
    keepalive: true,
  });
}

/**
 * Saves the student's work to the server: a moment after typing stops, one request at
 * a time, and again after a failure. Only the newest code of each problem is sent.
 */
export function useAttemptSaver() {
  const router = useRouter();
  const [status, setStatus] = useState<SaveStatus>('saved');
  const pending = useRef(new Map<string, AttemptChange>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sending = useRef<Promise<void> | null>(null);
  const failing = useRef(false);
  const changed = useRef(false);

  const sendAll = useCallback(async () => {
    let result: SaveStatus = 'saved';
    while (result === 'saved' && pending.current.size > 0) {
      const [problemId, change] = pending.current.entries().next().value!;
      pending.current.delete(problemId);

      // Checked here too, because a browser doesn't even send very long code with `keepalive`.
      const tooLong = change.code.length > MAX_SAVED_CODE_CHARS;
      const response = tooLong ? null : await put(problemId, change).catch(() => null);
      if (response?.ok) continue;

      if (tooLong || response?.status === 413) {
        // Sending it again won't help. The next edit tries again.
        result = 'too-long';
      } else {
        const newer = pending.current.get(problemId);
        pending.current.set(problemId, {
          ...change,
          ...newer,
          solved: change.solved || newer?.solved,
        });
        result = response?.status === 401 ? 'signed-out' : 'retrying';
      }
    }
    failing.current = result !== 'saved';
    setStatus(result);
    return result;
  }, []);

  /** Resolves when everything that could be sent has been. */
  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    // A running loop also picks up changes that arrive while it works.
    sending.current ??= sendAll().then((result) => {
      sending.current = null;
      if (result === 'retrying') timer.current = setTimeout(() => void flush(), RETRY_DELAY_MS);
    });
    return sending.current;
  }, [sendAll]);

  const save = useCallback(
    (problemId: string, change: AttemptChange, { now = false } = {}) => {
      const earlier = pending.current.get(problemId);
      pending.current.set(problemId, {
        ...earlier,
        ...change,
        solved: earlier?.solved || change.solved,
      });
      changed.current = true;
      setStatus('saving');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), now ? 0 : TYPING_DELAY_MS);
    },
    [flush]
  );

  // Don't lose the last edits when the page is hidden, closed or left.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const wasFailing = failing.current;
      void flush();
      // Ask before leaving only if some work may really be lost.
      if (pending.current.size > 0 || wasFailing) event.preventDefault();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      // Next.js keeps the pages it has loaded. Without a refresh, the Back button would
      // bring back the old code, and typing there would overwrite the new one.
      if (changed.current) void flush().then(() => router.refresh());
    };
  }, [flush, router]);

  return { status, save };
}
