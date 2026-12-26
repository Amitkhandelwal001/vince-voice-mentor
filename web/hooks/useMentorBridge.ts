'use client';

import { useEffect, useRef } from 'react';
import { ConnectionState, type Room, RpcError } from 'livekit-client';
import { MAX_REVIEW_CHARS } from '@/lib/limits';
import { type CompactRun, compactRun } from '@/lib/mentor/protocol';
import type { RunSummary } from '@/lib/runner';

/** Topics the app sends to the agent. Keep in sync with agent/src/agent.py. */
const TOPIC_EDITOR = 'mentor.editor';
const TOPIC_EVENT = 'mentor.event';

export interface EditorSnapshot {
  problemId: string;
  code: string;
  cursorLine: number;
  lastRun: CompactRun | null;
  /** Set on the "My code" page, where the student shows their own code. */
  own?: OwnCode;
}

export interface OwnCode {
  language: string;
  /** What the check of the code found, in words, for the mentor to talk about. */
  review: string;
}

export interface MentorHandlers {
  suggestLine: (line: number, code: string) => void;
  highlightLine: (line: number, note: string) => void;
  clearMarks: () => void;
  runTests: () => Promise<RunSummary | null>;
  openProblem: (problemId: string) => string | null;
  /** The agent charged a minute, and this many are left. */
  creditsChanged: (balance: number) => void;
}

const trim = (snapshot: EditorSnapshot): EditorSnapshot => ({
  ...snapshot,
  code: snapshot.code.slice(0, MAX_REVIEW_CHARS),
});

async function send(room: Room, topic: string, data: unknown) {
  if (room.state !== ConnectionState.Connected) return;
  try {
    await room.localParticipant.sendText(JSON.stringify(data), { topic });
  } catch (err) {
    console.warn(`[mentor] failed to send ${topic}`, err);
  }
}

/**
 * Connects the editor to the mentor agent:
 * - streams editor snapshots (debounced) and events to the agent over text streams
 * - registers RPC methods the agent calls to act in the editor
 */
export function useMentorBridge(
  room: Room,
  connected: boolean,
  agentConnected: boolean,
  snapshot: EditorSnapshot,
  handlers: MentorHandlers
) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  // RPC methods the agent can call.
  useEffect(() => {
    const parse = (payload: string) => {
      try {
        return JSON.parse(payload || '{}');
      } catch {
        throw new RpcError(1600, 'Invalid JSON payload');
      }
    };

    const methods: Record<string, (payload: string) => Promise<string>> = {
      'mentor.suggestLine': async (payload) => {
        const { line, code } = parse(payload);
        if (typeof code !== 'string' || !code.trim()) throw new RpcError(1601, 'code is required');
        handlersRef.current.suggestLine(Number(line) || 1, code);
        return 'shown';
      },
      'mentor.highlightLine': async (payload) => {
        const { line, note } = parse(payload);
        handlersRef.current.highlightLine(Number(line) || 1, String(note ?? ''));
        return 'highlighted';
      },
      'mentor.clearMarks': async () => {
        handlersRef.current.clearMarks();
        return 'cleared';
      },
      'mentor.runTests': async () => {
        const run = await handlersRef.current.runTests();
        return JSON.stringify(compactRun(run));
      },
      'mentor.openProblem': async (payload) => {
        const { problemId } = parse(payload);
        const title = handlersRef.current.openProblem(String(problemId));
        if (!title) throw new RpcError(1602, `Unknown problem: ${problemId}`);
        return title;
      },
      'mentor.credits': async (payload) => {
        const { balance } = parse(payload);
        if (!Number.isInteger(balance)) throw new RpcError(1603, 'balance is required');
        handlersRef.current.creditsChanged(balance);
        return 'shown';
      },
    };

    for (const [name, fn] of Object.entries(methods)) {
      room.registerRpcMethod(name, (data) => fn(data.payload));
    }
    return () => {
      for (const name of Object.keys(methods)) room.unregisterRpcMethod(name);
    };
  }, [room]);

  // Send the editor a moment after it changed. Nothing is prepared without a call.
  const { problemId, code, cursorLine, lastRun, own } = snapshot;
  useEffect(() => {
    if (!connected) return;
    const t = setTimeout(() => void send(room, TOPIC_EDITOR, trim(snapshotRef.current)), 600);
    return () => clearTimeout(t);
  }, [room, connected, problemId, code, cursorLine, lastRun, own]);

  // Resend the full snapshot as soon as the agent joins, so it never starts blind.
  useEffect(() => {
    if (connected && agentConnected) {
      void send(room, TOPIC_EDITOR, trim(snapshotRef.current));
    }
  }, [room, connected, agentConnected]);
}

export function sendMentorEvent(room: Room, event: Record<string, unknown>) {
  void send(room, TOPIC_EVENT, event);
}
