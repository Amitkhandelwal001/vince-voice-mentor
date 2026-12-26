'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircleIcon, XCircleIcon } from '@phosphor-icons/react/dist/ssr';
import { CodeLines } from '@/components/landing/code-lines';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';

// Not one of the practice problems, so the page gives nothing away.
const CODE = [
  'function countVowels(text) {',
  '  let count = 0;',
  '  for (const letter of text) {',
  "    if ('aeiou'.includes(letter)) count++;",
  '  }',
  '  return count;',
  '}',
];
const FIXED = CODE.with(2, '  for (const letter of text.toLowerCase()) {');

type Tests = 'waiting' | 'failing' | 'passing';

interface Moment {
  who: 'student' | 'mentor';
  says: string;
  /** What happens on the screen meanwhile. */
  meanwhile: string;
  code: string[];
  typed?: number;
  highlight?: { line: number; note?: string };
  tests: Tests;
}

const MOMENTS: Moment[] = [
  {
    who: 'student',
    says: 'It’s right for most words, but one test fails and I can’t see why.',
    meanwhile: 'You say what’s wrong, the way you’d tell a friend.',
    code: CODE,
    tests: 'waiting',
  },
  {
    who: 'mentor',
    says: 'Let’s watch it fail first. I’ll run your tests.',
    meanwhile: `${APP_NAME} starts the tests in your browser and reads the result.`,
    code: CODE,
    tests: 'failing',
  },
  {
    who: 'mentor',
    says: 'Take the word Orange through line four, one letter at a time. Which one does it skip?',
    meanwhile: 'It marks the line and asks. It doesn’t tell you what’s wrong with it.',
    code: CODE,
    highlight: { line: 4, note: 'try “Orange”' },
    tests: 'failing',
  },
  {
    who: 'student',
    says: 'The capital O! It only knows small letters.',
    meanwhile: 'You find it, and you type the fix. That’s why you’ll remember it.',
    code: FIXED,
    typed: 3,
    tests: 'waiting',
  },
  {
    who: 'mentor',
    says: 'Exactly, and now all three pass. What should it answer for an empty text?',
    meanwhile: 'A passing test isn’t the end: there’s one more thing to think about.',
    code: FIXED,
    tests: 'passing',
  },
];

function TestStrip({ tests }: { tests: Tests }) {
  return (
    <div className="border-border flex min-h-24 items-start border-t px-5 py-4 text-sm">
      {tests === 'waiting' && <p className="text-muted-foreground">Tests not run yet</p>}
      {tests === 'failing' && (
        <div key="failing" className="hint-in">
          <p className="text-fail flex items-center gap-2 font-semibold">
            <XCircleIcon aria-hidden weight="fill" className="size-5" /> 2 of 3 tests passed
          </p>
          <p className="mt-1.5 font-mono text-[13px]">
            (&quot;Orange&quot;) expected <strong>3</strong>, got <strong>2</strong>
          </p>
        </div>
      )}
      {tests === 'passing' && (
        <p key="passing" className="hint-in text-pass flex items-center gap-2 font-semibold">
          <CheckCircleIcon aria-hidden weight="fill" className="size-5" /> 3 of 3 tests passed
        </p>
      )}
    </div>
  );
}

/** One call, told by scrolling: the editor stays in view and follows the conversation. */
export function CallStory() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // A moment counts from when it reaches the part of the screen under the editor (small
    // screens) or beside its middle (large ones).
    const large = window.matchMedia('(min-width: 1024px)').matches;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: large ? '-50% 0px -50% 0px' : '-70% 0px -30% 0px' }
    );
    for (const item of list.current?.children ?? []) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  const moment = MOMENTS[active];

  return (
    <div className="mt-8 lg:grid lg:grid-cols-[5fr_6fr] lg:gap-14">
      <div className="bg-background sticky top-0 z-10 -mx-4 px-4 py-4 sm:-mx-6 sm:px-6 lg:order-last lg:mx-0 lg:flex lg:h-svh lg:items-center lg:p-0">
        {/* The words beside it say the same, so screen readers can skip the picture. */}
        <div aria-hidden className="bg-card w-full overflow-hidden rounded-lg border">
          <CodeLines small lines={moment.code} highlight={moment.highlight} typed={moment.typed} />
          <TestStrip tests={moment.tests} />
        </div>
      </div>

      <ol ref={list} className="pb-[20svh] lg:py-[27svh]">
        {MOMENTS.map(({ who, says, meanwhile }, i) => (
          <li
            key={says}
            data-index={i}
            className={cn(
              'flex min-h-[55svh] flex-col justify-center transition-opacity duration-300 lg:min-h-[46svh]',
              i !== active && 'lg:opacity-35'
            )}
          >
            <p className="text-muted-foreground text-sm">{who === 'student' ? 'You' : APP_NAME}</p>
            <p
              className={cn(
                'font-display mt-2 text-2xl leading-snug font-bold text-balance sm:text-3xl',
                who === 'mentor' && 'text-voice-ink'
              )}
            >
              “{says}”
            </p>
            <p className="text-muted-foreground mt-4 max-w-md text-pretty sm:text-lg">
              {meanwhile}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
