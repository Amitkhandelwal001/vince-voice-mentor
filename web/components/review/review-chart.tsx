'use client';

import { CheckCircleIcon, WarningIcon } from '@phosphor-icons/react/dist/ssr';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { type CodeReview, OPTIMIZATION_CHECKS } from '@/lib/review';
import type { RunSummary } from '@/lib/runner';
import { cn } from '@/lib/shadcn/utils';

type Tone = 'good' | 'missing' | 'serious' | 'small';

interface Segment {
  label: string;
  tone: Tone;
}

interface Row {
  name: string;
  figure: string;
  segments: Segment[];
}

const TONE_CLASS: Record<Tone, string> = {
  good: 'bg-pass',
  // The unfilled part of a bar: a light step of the same green.
  missing: 'bg-[color-mix(in_srgb,var(--pass)_22%,var(--background))]',
  serious: 'bg-fail',
  small: 'bg-muted-foreground',
};

function problemsFigure(serious: number, small: number) {
  if (serious + small === 0) return 'None found';
  return [serious && `${serious} serious`, small && `${small} small`].filter(Boolean).join(', ');
}

function toRows(review: CodeReview, run: RunSummary | null): Row[] {
  const { behaviours, problems, optimization, tests } = review;
  const serious = problems.filter((p) => p.severity === 'serious').length;
  // Passed parts first, so every bar fills from the left.
  const parts = (items: { label: string; good: boolean }[]): Segment[] =>
    [...items]
      .sort((a, b) => Number(b.good) - Number(a.good))
      .map(({ label, good }) => ({
        label: `${good ? 'Yes' : 'No'}: ${label}`,
        tone: good ? 'good' : 'missing',
      }));
  const count = (items: { good: boolean }[]) =>
    `${items.filter((i) => i.good).length} of ${items.length}`;

  const accuracy = behaviours.map((b) => ({ label: b.what, good: b.works }));
  const speed = optimization.map((o) => ({ label: OPTIMIZATION_CHECKS[o.check], good: o.good }));
  const ran = run && !run.fatalError && tests;
  const tested = ran
    ? run.results.map((r) => ({ label: tests.cases[r.index].name, good: r.passed }))
    : [];

  return [
    { name: 'Accuracy', figure: count(accuracy), segments: parts(accuracy) },
    {
      name: 'Problems',
      figure: problemsFigure(serious, problems.length - serious),
      segments: problems.map((p) => ({ label: p.title, tone: p.severity })),
    },
    {
      name: 'Tests',
      figure: ran ? count(tested) : run?.fatalError ? 'Didn’t run' : 'Not run',
      segments: parts(tested),
    },
    { name: 'Optimization', figure: count(speed), segments: parts(speed) },
  ];
}

/**
 * Four small bars. Each part of a bar is one thing that was checked. The lists under the
 * chart hold the same facts as text, so nothing here depends on colour or on hovering.
 */
export function ReviewChart({ review, run }: { review: CodeReview; run: RunSummary | null }) {
  return (
    <TooltipProvider delayDuration={100}>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
        {toRows(review, run).map((row) => (
          <div key={row.name} className="col-span-3 grid grid-cols-subgrid items-center">
            <dt>{row.name}</dt>
            <dd aria-hidden className="flex h-8 items-center gap-0.5">
              {row.segments.map((segment, i) => (
                <Tooltip key={i}>
                  <TooltipTrigger asChild>
                    {/* The target is as high as the row; only its middle is painted. */}
                    <span
                      className={cn(
                        'flex h-full items-center',
                        row.name === 'Problems' ? 'w-5' : 'flex-1'
                      )}
                    >
                      <span
                        className={cn(
                          'h-2 w-full',
                          TONE_CLASS[segment.tone],
                          i === 0 && 'rounded-l-full',
                          i === row.segments.length - 1 && 'rounded-r-full'
                        )}
                      />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-60">{segment.label}</TooltipContent>
                </Tooltip>
              ))}
            </dd>
            <dd className="flex items-center justify-end gap-1.5 font-semibold tabular-nums">
              {row.name === 'Problems' &&
                (review.problems.some((p) => p.severity === 'serious') ? (
                  <WarningIcon weight="fill" aria-hidden className="text-fail size-4" />
                ) : review.problems.length === 0 ? (
                  <CheckCircleIcon weight="fill" aria-hidden className="text-pass size-4" />
                ) : null)}
              {row.figure}
            </dd>
          </div>
        ))}
      </dl>
    </TooltipProvider>
  );
}
