'use client';

import { type ReactNode, memo } from 'react';
import { CheckIcon, XIcon } from '@phosphor-icons/react/dist/ssr';
import { TestList } from '@/components/mentor/test-results';
import { ReviewChart } from '@/components/review/review-chart';
import { RichText } from '@/components/ui/rich-text';
import { APP_NAME } from '@/lib/brand';
import { type CodeReview, OPTIMIZATION_CHECKS } from '@/lib/review';
import type { RunSummary } from '@/lib/runner';
import { cn } from '@/lib/shadcn/utils';

interface ReviewResultProps {
  review: CodeReview;
  run: RunSummary | null;
  /** Why the tests didn't run, if they didn't. */
  noRunReason: string | null;
  /** The code has changed since the check, so lines may be off. */
  outdated: boolean;
  onShowLine: (line: number, note: string) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border space-y-3 border-t pt-5">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Mark({ good }: { good: boolean }) {
  return good ? (
    <CheckIcon weight="bold" aria-label="Yes" className="text-pass mt-1 size-4 shrink-0" />
  ) : (
    <XIcon weight="bold" aria-label="No" className="text-fail mt-1 size-4 shrink-0" />
  );
}

export const ReviewResult = memo(function ReviewResult({
  review,
  run,
  noRunReason,
  outdated,
  onShowLine,
}: ReviewResultProps) {
  const lineButton = (line: number | null, note: string) =>
    line !== null && (
      <button
        type="button"
        disabled={outdated}
        onClick={() => onShowLine(line, note)}
        className="text-muted-foreground hover:text-foreground underline underline-offset-4 disabled:no-underline"
      >
        line {line}
      </button>
    );

  return (
    <div className="space-y-5 p-5 text-sm leading-6">
      <header className="space-y-2">
        <h2 className="font-display text-2xl leading-tight font-bold">{APP_NAME}’s check</h2>
        {outdated && (
          <p className="text-voice-ink">
            You’ve changed the code since this check. Check it again.
          </p>
        )}
        <p>
          <RichText text={review.summary} />
        </p>
      </header>

      <div className="bg-card border-border rounded-lg border px-4 py-2">
        <ReviewChart review={review} run={run} />
      </div>
      <p className="text-muted-foreground text-xs leading-5">
        {run && !run.fatalError
          ? `The tests really ran, here in your browser. The rest is ${APP_NAME}’s judgement, and it can be wrong.`
          : `This is ${APP_NAME}’s judgement, and it can be wrong.`}
      </p>

      <Section title="Problems">
        {review.problems.length === 0 ? (
          <p className="text-muted-foreground">{APP_NAME} found none.</p>
        ) : (
          <ul className="space-y-4">
            {review.problems.map((p) => (
              <li key={`${p.line}${p.title}`} className="space-y-1">
                <p className="font-semibold">
                  <RichText text={p.title} />
                </p>
                <p className="flex gap-2 text-xs">
                  <span
                    className={cn(p.severity === 'serious' ? 'text-fail' : 'text-muted-foreground')}
                  >
                    {p.severity === 'serious' ? 'Serious' : 'Small'}
                  </span>
                  {lineButton(p.line, p.title)}
                </p>
                <p>
                  <RichText text={p.detail} />
                </p>
                {p.hint && (
                  <p className="text-muted-foreground">
                    How to fix it: <RichText text={p.hint} />
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="What the code should do">
        <ul className="space-y-2">
          {review.behaviours.map((b) => (
            <li key={b.what} className="flex gap-2">
              <Mark good={b.works} />
              <div>
                <p>
                  <RichText text={b.what} />
                </p>
                {!b.works && b.why && (
                  <p className="text-muted-foreground">
                    <RichText text={b.why} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Tests">
        {run && !run.fatalError ? (
          <TestList run={run} />
        ) : (
          <p className="text-muted-foreground">{run?.fatalError ?? noRunReason}</p>
        )}
      </Section>

      <Section title="Optimization">
        <ul className="space-y-2">
          {review.optimization.map((o) => (
            <li key={o.check} className="flex gap-2">
              <Mark good={o.good} />
              <div>
                <p>{OPTIMIZATION_CHECKS[o.check]}</p>
                {o.note && (
                  <p className="text-muted-foreground">
                    <RichText text={o.note} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
});
