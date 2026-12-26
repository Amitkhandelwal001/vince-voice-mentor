'use client';

import { memo } from 'react';
import { CheckIcon, XIcon } from '@phosphor-icons/react/dist/ssr';
import type { RunSummary } from '@/lib/runner';
import { cn } from '@/lib/shadcn/utils';

interface TestResultsProps {
  run: RunSummary | null;
  running: boolean;
}

export const TestResults = memo(function TestResults({ run, running }: TestResultsProps) {
  if (running) {
    return <p className="text-muted-foreground p-4 text-sm">Running tests…</p>;
  }
  if (!run) {
    return (
      <p className="text-muted-foreground p-4 text-sm leading-6">
        No test run yet. Press{' '}
        <kbd className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-xs">⌘ ↵</kbd>{' '}
        (<kbd className="font-mono text-xs">Ctrl ↵</kbd> on Windows), or say “run my tests” on a
        call.
      </p>
    );
  }
  if (run.fatalError) {
    return <p className="text-fail p-4 font-mono text-sm break-words">{run.fatalError}</p>;
  }

  const allPassed = run.passed === run.total;
  return (
    <div className="space-y-2.5 p-4">
      <p className={cn('text-sm font-semibold', allPassed ? 'text-pass' : 'text-fail')}>
        {allPassed
          ? `Solved. All ${run.total} tests passed.`
          : `${run.passed} of ${run.total} tests passed`}
      </p>
      <TestList run={run} />
    </div>
  );
});

/** Each test, with what it expected if it failed. */
export function TestList({ run }: { run: RunSummary }) {
  return (
    <ul className="grid gap-1 font-mono text-xs leading-5">
      {run.results.map((r) => (
        <li
          key={r.index}
          className={cn(
            'flex items-start gap-2 rounded-md px-2.5 py-1.5',
            r.passed ? 'bg-pass-wash' : 'bg-fail-wash'
          )}
        >
          {r.passed ? (
            <CheckIcon weight="bold" aria-label="Passed" className="text-pass mt-0.5 size-4" />
          ) : (
            <XIcon weight="bold" aria-label="Failed" className="text-fail mt-0.5 size-4" />
          )}
          <div className="min-w-0 break-all">
            <span>({r.input})</span>
            {!r.passed && (
              <div>
                expected <b>{r.expected}</b>, got <b>{r.error ? `error: ${r.error}` : r.actual}</b>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
