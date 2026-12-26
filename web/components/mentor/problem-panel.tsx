'use client';

import { memo, useEffect, useState } from 'react';
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react/dist/ssr';
import { RichText } from '@/components/ui/rich-text';
import { DIFFICULTIES, type Problem, problemsOf } from '@/lib/problems';
import { cn } from '@/lib/shadcn/utils';

interface ProblemPanelProps {
  current: Problem;
  solved: Record<string, unknown>;
  onSelect: (id: string) => void;
}

export const ProblemPanel = memo(function ProblemPanel({
  current,
  solved,
  onSelect,
}: ProblemPanelProps) {
  // The student can look at another level without leaving the problem. When a problem of
  // another level opens, for example because the mentor opened it, the list follows.
  const [level, setLevel] = useState(current.difficulty);
  useEffect(() => setLevel(current.difficulty), [current]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div role="group" aria-label="Difficulty" className="grid grid-cols-3 gap-1 px-2 pt-2">
        {DIFFICULTIES.map((d) => {
          const all = problemsOf(d);
          const done = all.filter((p) => solved[p.id]).length;
          return (
            <button
              key={d}
              aria-pressed={level === d}
              onClick={() => setLevel(d)}
              className={cn(
                'flex items-baseline justify-center gap-1.5 rounded-md py-1.5 text-sm transition-colors',
                level === d
                  ? 'bg-voice text-voice-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {d}
              <span className="text-xs font-normal tabular-nums">
                {done}/{all.length}
                <span className="sr-only"> solved</span>
              </span>
            </button>
          );
        })}
      </div>

      <nav
        aria-label={`${level} problems`}
        className="border-border flex max-h-[42%] shrink-0 flex-col gap-px overflow-y-auto border-b p-2"
      >
        {problemsOf(level).map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            aria-current={p.id === current.id ? 'true' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors',
              p.id === current.id
                ? 'bg-muted text-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {solved[p.id] ? (
              <CheckCircleIcon
                weight="fill"
                aria-label="Solved"
                className="text-solved size-4 shrink-0"
              />
            ) : (
              <CircleIcon aria-hidden className="text-input size-4 shrink-0" />
            )}
            <span className="flex-1 truncate">{p.title}</span>
          </button>
        ))}
      </nav>

      <article className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-sm leading-6">
        <header>
          <h1 className="font-display text-2xl leading-tight font-bold text-balance">
            {current.title}
          </h1>
          <p className="text-muted-foreground mt-1">
            {current.difficulty}, {current.topic.toLowerCase()}
          </p>
        </header>
        {current.description.split('\n\n').map((para, i) => (
          <p key={i}>
            <RichText text={para} />
          </p>
        ))}
        {current.examples.map((ex, i) => (
          <section key={i} className="space-y-1">
            <h2 className="font-semibold">Example {i + 1}</h2>
            <div className="border-input border-l-2 pl-3 font-mono text-xs leading-5 break-words">
              <div>
                <span className="text-muted-foreground">in </span> {ex.input}
              </div>
              <div>
                <span className="text-muted-foreground">out</span> {ex.output}
              </div>
              {ex.explanation && (
                <div className="text-muted-foreground font-sans">{ex.explanation}</div>
              )}
            </div>
          </section>
        ))}
        <section className="space-y-1">
          <h2 className="font-semibold">Constraints</h2>
          <ul className="text-muted-foreground list-disc space-y-0.5 pl-5">
            {current.constraints.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
        <section className="space-y-1">
          <h2 className="font-semibold">Once it works</h2>
          <p className="text-muted-foreground">{current.challenge}</p>
        </section>
      </article>
    </div>
  );
});
