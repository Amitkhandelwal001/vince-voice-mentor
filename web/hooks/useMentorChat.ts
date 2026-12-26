'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type ChatError,
  type ChatMessage,
  type EditorForChat,
  readEvents,
  toChatRequest,
} from '@/lib/mentor/protocol';
import { findSecrets } from '@/lib/secrets';

/** What the chat needs from the page around it. */
export interface ChatHost {
  getEditor: () => EditorForChat;
  highlightLine: (line: number, note: string) => void;
  suggestLine: (line: number, code: string) => void;
  /** Only on the practice page. */
  openProblem?: (problemId: string) => void;
}

export interface ChatEntry extends ChatMessage {
  id: string;
}

const entry = (role: ChatMessage['role'], text: string): ChatEntry => ({
  id: crypto.randomUUID(),
  role,
  text,
});

/** Talks to /api/chat. `before` is what was already said, for example on a call. */
export function useMentorChat(host: ChatHost, before: ChatMessage[]) {
  const [entries, setEntries] = useState(() => before.map((m) => entry(m.role, m.text)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const request = useRef<AbortController | null>(null);

  // Leaving the page also stops the answer, and with it the cost.
  useEffect(() => () => request.current?.abort(), []);
  const stop = useCallback(() => request.current?.abort(), []);

  /** Returns false if the message was refused and should go back into the box. */
  const send = async (text: string): Promise<boolean> => {
    const editor = host.getEditor();
    // The server checks again, but a key is best kept on this computer.
    if (findSecrets(`${editor.code}\n${text}`).some((s) => s.certain)) {
      setError('secret');
      return false;
    }

    const question = entry('student', text);
    const reply = entry('mentor', '');
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    setEntries([...entries, question]);

    let answered = false;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toChatRequest([...entries, question], editor)),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const answer = await response.json().catch(() => null);
        setError(answer?.error ?? 'failed');
        setEntries(entries);
        return false;
      }

      for await (const event of readEvents(response.body)) {
        switch (event.type) {
          case 'text':
            answered = true;
            reply.text += event.text;
            setEntries([...entries, question, { ...reply }]);
            break;
          case 'highlight':
            host.highlightLine(event.line, event.note);
            break;
          case 'suggest':
            reply.line = event.code;
            host.suggestLine(event.line, event.code);
            break;
          case 'open':
            host.openProblem?.(event.problemId);
            break;
          case 'error':
            throw new Error('The answer broke off');
        }
      }
      return true;
    } catch {
      if (controller.signal.aborted) return true;
      setError('failed');
      if (answered) return true;
      setEntries(entries);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const thinking = busy && entries.at(-1)?.role === 'student';
  return { entries, busy, thinking, error, send, stop };
}
