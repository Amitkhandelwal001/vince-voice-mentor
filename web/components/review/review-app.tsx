'use client';

import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';
import { useAgent, useSessionContext } from '@livekit/components-react';
import {
  CodeEditor,
  type Highlight,
  type Suggestion,
  applySuggestion,
} from '@/components/mentor/code-editor';
import { MentorPanel } from '@/components/mentor/mentor-panel';
import { LanguagePicker } from '@/components/review/language-picker';
import { SecretsNotice } from '@/components/review/secrets-notice';
import { BrandMark } from '@/components/site/brand-mark';
import { Workspace, type WorkspaceView } from '@/components/site/workspace';
import { Button } from '@/components/ui/button';
import { useCredits } from '@/hooks/useCredits';
import { type OwnCode, sendMentorEvent, useMentorBridge } from '@/hooks/useMentorBridge';
import type { ChatHost } from '@/hooks/useMentorChat';
import { APP_NAME } from '@/lib/brand';
import { MAX_REVIEW_CHARS, REVIEWS_PER_DAY } from '@/lib/limits';
import { type EditorForChat, compactRun } from '@/lib/mentor/protocol';
import {
  type CodeReview,
  LANGUAGES,
  type LanguageId,
  describeReview,
  guessLanguage,
  toRunnableScript,
} from '@/lib/review';
import { type RunSummary, runTests } from '@/lib/runner';
import { type SecretFinding, findSecrets } from '@/lib/secrets';

// The result brings a tooltip library with it. It loads while the first check runs.
const loadResult = () => import('@/components/review/review-result').then((m) => m.ReviewResult);
const ReviewResult = dynamic(loadResult);

interface Result {
  /** The code and language this result is about. */
  code: string;
  language: LanguageId;
  review: CodeReview;
  run: RunSummary | null;
  noRunReason: string | null;
}

const ERRORS: Record<string, string> = {
  'signed-out': 'You’re signed out. Sign in again, then check your code.',
  'too-long': 'This code is too long to check. Paste the part you’re unsure about.',
  secret: 'This code seems to hold a password or key. Remove it, then check again.',
  'not-code': 'This doesn’t look like code. Paste a function, a class or a script.',
  limit: `You’ve used today’s ${REVIEWS_PER_DAY} checks. You can check code again tomorrow.`,
  'site-limit':
    'This is a small demo, and all visitors together have used up its checks for now. Try again tomorrow.',
  unavailable: 'Checks need LiveKit keys. Add them to web/.env.local, then restart.',
};
const FAILED = 'The check didn’t finish. Your code is still here: try again in a moment.';

const THINGS_TO_SAY = [
  'What should I fix first?',
  'Show me the line that breaks.',
  'How do I make this faster?',
];

/** Runs the tests from a review on the student's code, if that is possible. */
async function runReviewTests(review: CodeReview, code: string, language: LanguageId) {
  const none = (noRunReason: string) => ({ run: null, noRunReason });
  if (language !== 'javascript') return none('Tests can only run on JavaScript for now.');
  if (!review.tests) return none('There’s no function here that can be tested by itself.');
  const script = toRunnableScript(code);
  if (script === null)
    return none('This code needs other files or packages, so it can’t run here.');
  const { functionName, cases } = review.tests;
  const run = await runTests({ functionName, tests: cases, compare: 'exact' }, script);
  return { run, noRunReason: null };
}

function SecretsWarning({
  findings,
  onShowLine,
  onAllow,
}: {
  findings: SecretFinding[];
  onShowLine: (line: number) => void;
  onAllow: () => void;
}) {
  const [first] = findings;
  const certain = findings.some((f) => f.certain);
  return (
    <div role="alert" className="bg-fail-wash border-border space-y-2 border-b px-5 py-3 text-sm">
      <p>
        <strong className="font-semibold">
          Line {first.line} looks like {first.kind}
          {findings.length > 1 && `, and so do ${findings.length - 1} more`}.
        </strong>{' '}
        {certain
          ? `Remove it before ${APP_NAME} checks your code. Nothing has been sent.`
          : 'If it’s real, remove it. Nothing has been sent.'}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="xs" onClick={() => onShowLine(first.line)}>
          Show line {first.line}
        </Button>
        {!certain && (
          <Button variant="outline" size="xs" onClick={onAllow}>
            It’s not a real secret
          </Button>
        )}
      </div>
    </div>
  );
}

interface ReviewAppProps {
  aiReady: boolean;
  chatReady: boolean;
  initialBalance: number;
}

export function ReviewApp({ aiReady, chatReady, initialBalance }: ReviewAppProps) {
  const session = useSessionContext();
  const agent = useAgent();
  const { resolvedTheme } = useTheme();
  const { balance, setBalance, refresh } = useCredits(initialBalance, session.isConnected);

  const [accepted, setAccepted] = useState(false);
  const [view, setView] = useState<WorkspaceView>('code');
  const [code, setCode] = useState('');
  const [chosenLanguage, setChosenLanguage] = useState<LanguageId | null>(null);
  const [allowed, setAllowed] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [cursorLine, setCursorLine] = useState(1);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);

  // The language can wait until the student stops typing. The search for secrets can't: it
  // decides what may be sent.
  const settledCode = useDeferredValue(code);
  const guessed = useMemo(() => guessLanguage(settledCode), [settledCode]);
  const language = chosenLanguage ?? guessed;
  const findings = useMemo(() => findSecrets(code), [code]);
  // The student's "it's not real" counts for exactly these lines, not for a later paste.
  const flaggedLines = useMemo(() => {
    const lines = code.split('\n');
    return findings.map((f) => lines[f.line - 1]).join('\n');
  }, [code, findings]);
  const hasSecret =
    findings.some((f) => f.certain) || (findings.length > 0 && allowed !== flaggedLines);
  const tooLong = code.length > MAX_REVIEW_CHARS;
  const canCheck = aiReady && code.trim() !== '' && !hasSecret && !tooLong && !checking;

  const label = LANGUAGES.find((l) => l.id === language)?.label ?? language;
  const outdated = result !== null && result.code !== code;
  const own = useMemo<OwnCode>(
    () => ({
      language: label,
      review: hasSecret
        ? 'The code is hidden from you, because it seems to hold a password or key. Ask the student to remove it.'
        : result && !outdated
          ? describeReview(result.review, result.run)
          : 'Not checked yet, or changed since the last check.',
    }),
    [label, hasSecret, result, outdated]
  );
  const run = result?.run ?? null;
  const lastRunForMentor = useMemo(() => compactRun(run), [run]);

  const check = async () => {
    setChecking(true);
    setError(null);
    setHighlight(null);
    setView('info');
    void loadResult().catch(() => {});
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, notSecret: findings.length > 0 }),
      });
      const answer = await response.json().catch(() => null);
      if (!response.ok || !answer) {
        setError(ERRORS[answer?.error] ?? FAILED);
        return;
      }
      const review: CodeReview = answer;
      const checked = {
        code,
        language,
        review,
        ...(await runReviewTests(review, code, language)),
      };
      setResult(checked);
      sendMentorEvent(session.room, {
        type: 'code_checked',
        own: { language: label, review: describeReview(checked.review, checked.run) },
      });
    } catch {
      setError(FAILED);
    } finally {
      setChecking(false);
    }
  };

  const showLine = useCallback((line: number, note = '') => {
    setHighlight({ line, note });
    setView('code');
  }, []);

  const acceptSuggestion = () => {
    if (!suggestion) return;
    setCode(applySuggestion(code, suggestion));
    setSuggestion(null);
  };

  // The mentor never sees code that may hold a secret.
  const visibleCode = hasSecret ? '' : code;
  const editorForChat: EditorForChat = {
    kind: 'own',
    language: label,
    review: own.review,
    code: tooLong ? '' : visibleCode,
    cursorLine,
    lastRun: lastRunForMentor,
  };

  // Refs give the mentor's calls the latest state without registering them again.
  const latest = useRef({ code, language, result, editorForChat });
  latest.current = { code, language, result, editorForChat };

  const rerunTests = useCallback(async (): Promise<RunSummary | null> => {
    const { code: now, language: lang, result: last } = latest.current;
    if (!last) return null;
    const { run } = await runReviewTests(last.review, now, lang);
    if (run && now === last.code) setResult({ ...last, run });
    return run;
  }, []);

  const chat = useMemo<ChatHost | null>(
    () =>
      chatReady
        ? {
            getEditor: () => latest.current.editorForChat,
            suggestLine: (line, c) => setSuggestion({ line, code: c }),
            highlightLine: (line, note) => setHighlight({ line, note }),
          }
        : null,
    [chatReady]
  );

  useMentorBridge(
    session.room,
    session.isConnected,
    agent.isConnected,
    {
      problemId: 'own-code',
      code: visibleCode,
      cursorLine,
      lastRun: lastRunForMentor,
      own,
    },
    {
      suggestLine: (line, c) => {
        setSuggestion({ line, code: c });
        setView('code');
      },
      highlightLine: showLine,
      clearMarks: () => {
        setSuggestion(null);
        setHighlight(null);
      },
      runTests: rerunTests,
      openProblem: () => null,
      creditsChanged: setBalance,
    }
  );

  if (!accepted) return <SecretsNotice onAccept={() => setAccepted(true)} />;

  const info = (
    <div aria-live="polite" aria-busy={checking} className="h-full overflow-y-auto">
      {error && (
        <p role="alert" className="bg-fail-wash px-5 py-3 text-sm leading-6">
          {error}
        </p>
      )}
      {checking ? (
        <div className="space-y-4 p-5">
          <BrandMark className="h-8 motion-safe:animate-pulse" />
          <p className="text-sm">{APP_NAME} is reading your code. This takes a few seconds.</p>
        </div>
      ) : result ? (
        <ReviewResult
          review={result.review}
          run={result.run}
          noRunReason={result.noRunReason}
          outdated={outdated}
          onShowLine={showLine}
        />
      ) : (
        <div className="space-y-4 p-5 text-sm leading-6">
          <h1 className="font-display text-2xl leading-tight font-bold">Check your own code</h1>
          <p>Paste your code, then press “Check my code”. You’ll see:</p>
          <dl className="space-y-3">
            {[
              ['Accuracy', 'how much of its job the code does right'],
              ['Problems', 'bugs and security holes, with the line'],
              ['Tests', `written by ${APP_NAME}, and run on JavaScript code`],
              ['Optimization', 'speed, memory and needless work'],
            ].map(([name, what]) => (
              <div key={name}>
                <dt className="font-semibold">{name}</dt>
                <dd className="text-muted-foreground">{what}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground">
            You get {REVIEWS_PER_DAY} checks a day. They don’t use your call minutes.
          </p>
        </div>
      )}
    </div>
  );

  const editor = (
    <div className="flex h-full flex-col">
      <div className="border-border flex flex-wrap items-center gap-2 border-b py-2 pr-3 pl-5">
        <LanguagePicker
          chosen={chosenLanguage}
          guessed={guessed}
          hasCode={code.trim() !== ''}
          onChange={setChosenLanguage}
        />
        <span className="text-muted-foreground hidden text-xs sm:inline">Not saved</span>
        {suggestion && (
          // Touch keyboards have no Tab key, so small screens get a button.
          <Button variant="outline" size="sm" className="lg:hidden" onClick={acceptSuggestion}>
            Use this line
          </Button>
        )}
        <Button size="sm" className="ml-auto" disabled={!canCheck} onClick={() => void check()}>
          {checking ? 'Checking…' : 'Check my code'}
        </Button>
      </div>

      {hasSecret ? (
        <SecretsWarning
          findings={findings}
          onShowLine={(line) => showLine(line, 'remove this')}
          onAllow={() => setAllowed(flaggedLines)}
        />
      ) : tooLong ? (
        <p role="alert" className="bg-fail-wash border-border border-b px-5 py-3 text-sm">
          {ERRORS['too-long']} The limit is {MAX_REVIEW_CHARS.toLocaleString('en')} characters, and
          this has {code.length.toLocaleString('en')}.
        </p>
      ) : !aiReady ? (
        <p className="text-muted-foreground border-border border-b px-5 py-3 text-sm">
          {ERRORS.unavailable}
        </p>
      ) : null}

      <div className="relative min-h-0 flex-1">
        {code === '' && (
          <p
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-4 left-24 z-10 text-sm"
          >
            Paste your code here
          </p>
        )}
        <CodeEditor
          language={language}
          value={code}
          onChange={(value) => {
            setCode(value);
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
    </div>
  );

  return (
    <Workspace
      infoLabel="Result"
      view={view}
      onViewChange={setView}
      balance={balance}
      onCall={session.isConnected}
      info={info}
      code={editor}
      mentor={
        <MentorPanel
          voiceReady={aiReady}
          balance={balance}
          onCallFailed={refresh}
          chat={chat}
          thingsToSay={THINGS_TO_SAY}
          withoutCalls="You can still check your code here."
        />
      }
    />
  );
}
