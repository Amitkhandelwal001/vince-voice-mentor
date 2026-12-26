'use client';

import { CodeLines } from '@/components/landing/code-lines';
import { Spoken } from '@/components/landing/spoken';
import { BrandMark } from '@/components/site/brand-mark';
import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';

const CODE = [
  'function twoSum(nums, target) {',
  '',
  '  for (let i = 0; i < nums.length; i++) {',
  '    for (let j = i + 1; j < nums.length; j++) {',
  '      if (nums[i] + nums[j] === target) return [i, j];',
  '    }',
  '  }',
  '}',
];

interface Step {
  /** Name of the rung, shown under the bars. */
  rung?: string;
  says: string;
  /** What the student presses to get to the next step. */
  next: string;
  highlight?: number;
  ghost?: { line: number; code: string };
}

export const STEPS: Step[] = [
  {
    says: 'This works, but it checks every pair. Want to make it faster?',
    next: 'I’m stuck',
  },
  {
    rung: 'A question',
    says: 'You’re holding a 2 and the target is 9. What number are you hoping to find?',
    next: 'Still stuck',
    highlight: 4,
  },
  {
    rung: 'The concept',
    says: 'You loop again to find that number. What could tell you “I’ve seen it” straight away? Think about a map.',
    next: 'Still stuck',
    highlight: 4,
  },
  {
    rung: 'The steps',
    says: 'Walk the list once. For each number, work out its partner and check the map. If it isn’t there, store the number with its index.',
    next: 'Just tell me the line',
    highlight: 3,
  },
  {
    rung: 'One line',
    says: 'Try this on line two: const seen equals new Map. The rest is yours.',
    next: 'Start over',
    ghost: { line: 2, code: '  const seen = new Map();' },
  },
];

const RUNGS = STEPS.slice(1).map((step) => step.rung);

interface HintLadderDemoProps {
  level: number;
  onNext: () => void;
}

/** A scripted walk up the hint ladder. No call is made: the replies are fixed. */
export function HintLadderDemo({ level, onNext }: HintLadderDemoProps) {
  const step = STEPS[level];

  return (
    // Always black, also in the light theme: it sits on orange.
    <figure className="dark bg-background text-foreground min-w-0 overflow-hidden rounded-lg">
      <CodeLines
        lines={CODE}
        highlight={step.highlight ? { line: step.highlight } : undefined}
        ghost={step.ghost}
      />

      <figcaption className="border-border border-t p-5">
        <div className="flex items-start gap-4">
          <BrandMark level={level} className="mt-1 h-6" />
          <div className="min-h-32 flex-1 sm:min-h-24">
            <p aria-live="polite" key={level} className="text-pretty sm:text-lg">
              <span className="sr-only">{APP_NAME} says: </span>
              <Spoken text={step.says} />
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {RUNGS.map((rung, i) => (
              <li
                key={rung}
                aria-current={level === i + 1 ? 'step' : undefined}
                className={cn(
                  'transition-colors',
                  level === i + 1 ? 'text-voice-ink font-semibold' : 'text-muted-foreground'
                )}
              >
                {rung}
              </li>
            ))}
          </ol>
          <Button variant="outline" onClick={onNext}>
            {step.next}
          </Button>
        </div>
      </figcaption>
    </figure>
  );
}
