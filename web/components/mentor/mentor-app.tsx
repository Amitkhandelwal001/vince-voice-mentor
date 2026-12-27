'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { useAgent, useSessionContext } from '@livekit/components-react';
import { PlayIcon } from '@phosphor-icons/react/dist/ssr';
import {
  CodeEditor,
  type Highlight,
  type Suggestion,
  applySuggestion,
} from '@/components/mentor/code-editor';
import { MentorPanel } from '@/components/mentor/mentor-panel';
import { ProblemPanel } from '@/components/mentor/problem-panel';
import { TestResults } from '@/components/mentor/test-results';
import { Workspace, type WorkspaceView } from '@/components/site/workspace';
import { Button } from '@/components/ui/button';
import { type SaveStatus, useAttemptSaver } from '@/hooks/useAttemptSaver';
import { useCredits } from '@/hooks/useCredits';
import { sendMentorEvent, useMentorBridge } from '@/hooks/useMentorBridge';
import type { ChatHost } from '@/hooks/useMentorChat';
import type { SavedAttempt } from '@/lib/attempts';
import { compactRun } from '@/lib/mentor/protocol';
import { PROBLEMS, getProblem } from '@/lib/problems';
import { type RunSummary, runTests } from '@/lib/runner';
import { cn } from '@/lib/shadcn/utils';

const SAVE_LABEL: Record<SaveStatus, string> = {
  saved: 'Saved',
  saving: 'Saving…',
  retrying: 'Not saved yet. Trying again…',
  'too-long': 'Too long to save',
  'signed-out': 'Not saved. Sign in again.',
};

interface MentorAppProps {
  /** False when no LiveKit credentials are set, so a call can't be started. */
  voiceReady: boolean;
  /** True when there is a text chat for students without voice minutes. */
  chatReady: boolean;
  initialProblemId: string;
  initialAttempts: Record<string, SavedAttempt>;
  initialBalance: number;
}

export function MentorApp({
  voiceReady,
  chatReady,
  initialProblemId,
  initialAttempts,
  initialBalance,
}: MentorAppProps) {
  const session = useSessionContext();
  const agent = useAgent();
  const { resolvedTheme } = useTheme();

  const [problemId, setProblemId] = useState(initialProblemId);
  const [view, setView] = useState<WorkspaceView>('code');
  const [codes, setCodes] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initialAttempts).map(([id, a]) => [id, a.code]))
  );
  const [runs, setRuns] = useState<Record<string, RunSummary>>({});
  const [running, setRunning] = useState(false);
  const [cursorLine, setCursorLine] = useState(2);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);

  const [solved, setSolved] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(Object.entries(initialAttempts).map(([id, a]) => [id, a.solvedAt !== null]))
  );
  const { status: saveStatus, save } = useAttemptSaver();
  const { balance, setBalance, refresh } = useCredits(initialBalance, session.isConnected);

  const problem = getProblem(problemId);
  const code = codes[problemId] ?? problem.starterCode;
  const lastRun = runs[problemId] ?? null;
  const lastRunForMentor = useMemo(() => compactRun(lastRun), [lastRun]);

  // Refs give RPC handlers the latest state without re-registering them.
  const latest = useRef({ problem, code, codes, cursorLine, lastRun: lastRunForMentor });
  latest.current = { problem, code, codes, cursorLine, lastRun: lastRunForMentor };
  const newestRun = useRef(0);

  const setCode = useCallback(
    (value: string) => {
      setCodes((prev) => ({ ...prev, [problemId]: value }));
      save(problemId, { code: value });
    },
    [problemId, save]
  );

  const handleRun = useCallback(async () => {
    const { problem: p, code: c } = latest.current;
    const id = ++newestRun.current;
    setRunning(true);
    const run = await runTests(p, c);
    if (id === newestRun.current) setRunning(false);
    // The student has fixed the code and run it again meanwhile: that result counts.
    else if (latest.current.problem.id === p.id) return run;
    setRuns((prev) => ({ ...prev, [p.id]: run }));
    const passedAll = !run.fatalError && run.passed === run.total;
    if (passedAll) setSolved((prev) => ({ ...prev, [p.id]: true }));
    save(
      p.id,
      {
        // A run can take seconds. What was typed during it must not be lost.
        code: latest.current.codes[p.id] ?? c,
        run: { passed: run.passed, total: run.total },
        solved: passedAll,
      },
      { now: true }
    );
    sendMentorEvent(session.room, { type: 'tests_run', problemId: p.id, run: compactRun(run) });
    return run;
  }, [session.room, save]);

  const clearMarks = useCallback(() => {
    setSuggestion(null);
    setHighlight(null);
  }, []);

  const openProblem = useCallback(
    (id: string) => {
      const p = PROBLEMS.find((x) => x.id === id);
      if (!p) return null;
      setProblemId(p.id);
      clearMarks();
      // Keep the address in step, so a refresh or a shared link opens the same problem.
      window.history.replaceState(null, '', `/practice?problem=${p.id}`);
      sendMentorEvent(session.room, { type: 'problem_opened', problemId: p.id });
      return p.title;
    },
    [session.room, clearMarks]
  );

  const acceptSuggestion = useCallback(() => {
    if (!suggestion) return;
    setCode(applySuggestion(latest.current.code, suggestion));
    setSuggestion(null);
    sendMentorEvent(session.room, { type: 'suggestion_accepted', code: suggestion.code });
  }, [suggestion, setCode, session.room]);

  const chat = useMemo<ChatHost | null>(
    () =>
      chatReady
        ? {
            getEditor: () => {
              const { problem: p, code: c, cursorLine: at, lastRun: ran } = latest.current;
              return { kind: 'problem', problemId: p.id, code: c, cursorLine: at, lastRun: ran };
            },
            // Unlike on a call, small screens stay on the chat: the answer is there to read.
            suggestLine: (line, c) => setSuggestion({ line, code: c }),
            highlightLine: (line, note) => setHighlight({ line, note }),
            openProblem,
          }
        : null,
    [chatReady, openProblem]
  );

  useMentorBridge(
    session.room,
    session.isConnected,
    agent.isConnected,
    { problemId, code, cursorLine, lastRun: lastRunForMentor },
    {
      // On small screens, bring the editor forward so the mark is seen.
      suggestLine: (line, c) => {
        setSuggestion({ line, code: c });
        setView('code');
      },
      highlightLine: (line, note) => {
        setHighlight({ line, note });
        setView('code');
      },
      clearMarks,
      runTests: handleRun,
      openProblem,
      creditsChanged: setBalance,
    }
  );

  // Dev-only hooks to rehearse editor marks without an agent:
  // mentorDebug.suggest(2, 'const seen = new Map();'), mentorDebug.highlight(3, 'why here?')
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    const w = window as unknown as Record<string, unknown>;
    w.mentorDebug = {
      suggest: (line: number, c: string) => setSuggestion({ line, code: c }),
      highlight: (line: number, note: string) => setHighlight({ line, note }),
      clear: clearMarks,
    };
    return () => {
      delete w.mentorDebug;
    };
  }, [clearMarks]);

  // ⌘/Ctrl + Enter runs tests from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        // Capture phase + stopPropagation keeps Monaco from also inserting a line.
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) void handleRun();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [handleRun]);

  return (
    <Workspace
      infoLabel="Problem"
      view={view}
      onViewChange={setView}
      balance={balance}
      onCall={session.isConnected}
      info={<ProblemPanel current={problem} solved={solved} onSelect={openProblem} />}
      mentor={
        <MentorPanel voiceReady={voiceReady} balance={balance} onCallFailed={refresh} chat={chat} />
      }
      code={
        <div className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_minmax(8.5rem,30%)]">
          <div className="border-border flex items-center gap-2 border-b py-2 pr-3 pl-5">
            <span className="hidden truncate font-mono text-sm sm:inline">
              {problem.functionName}.js
            </span>
            <span
              role="status"
              className={cn(
                'truncate text-xs',
                saveStatus === 'saved' || saveStatus === 'saving'
                  ? 'text-muted-foreground'
                  : 'text-fail'
              )}
            >
              {SAVE_LABEL[saveStatus]}
            </span>
            {suggestion && (
              // Touch keyboards have no Tab key, so small screens get a button.
              <Button size="sm" className="ml-auto lg:hidden" onClick={acceptSuggestion}>
                Use this line
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className={cn('ml-auto', suggestion && 'hidden lg:inline-flex')}
              onClick={() => {
                setCode(problem.starterCode);
                clearMarks();
              }}
            >
              Reset
            </Button>
            <Button size="sm" onClick={() => void handleRun()} disabled={running}>
              <PlayIcon weight="fill" /> Run tests
            </Button>
          </div>

          <div className="min-h-0">
            <CodeEditor
              key={problemId}
              value={code}
              onChange={(v) => {
                setCode(v);
                if (highlight) setHighlight(null);
              }}
              onCursorLine={setCursorLine}
              suggestion={suggestion}
              highlight={highlight}
              onAcceptSuggestion={acceptSuggestion}
              onDismissSuggestion={() => setSuggestion(null)}
              dark={resolvedTheme === 'dark'}
            />
          </div>

          <div aria-live="polite" className="border-border min-h-0 overflow-y-auto border-t">
            <TestResults run={lastRun} running={running} />
          </div>
        </div>
      }
    />
  );
}
