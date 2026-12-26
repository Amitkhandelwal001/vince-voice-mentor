import Link from 'next/link';
import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react/dist/ssr';
import { LocalDate } from '@/components/dashboard/local-date';
import { Button } from '@/components/ui/button';
import type { SavedWork } from '@/lib/attempts';
import { APP_NAME } from '@/lib/brand';
import { DIFFICULTIES, PROBLEMS, problemsOf } from '@/lib/problems';
import { cn } from '@/lib/shadcn/utils';

interface DashboardProps {
  work: SavedWork;
  /** True when students without minutes can write instead. */
  chatReady: boolean;
}

export function Dashboard({ work, chatReady }: DashboardProps) {
  const solved = Object.fromEntries(
    Object.entries(work.attempts).map(([id, attempt]) => [id, attempt.solvedAt])
  );
  // Opening a problem and leaving the starter code as it was doesn't count as a start.
  const started = new Set(
    PROBLEMS.filter((p) => p.id in work.attempts && work.attempts[p.id].code !== p.starterCode).map(
      (p) => p.id
    )
  );
  const solvedCount = PROBLEMS.filter((p) => solved[p.id]).length;
  const { balance, minutesUsed } = work;

  const unsolved = PROBLEMS.filter((p) => !solved[p.id]);
  const next =
    unsolved.find((p) => p.id === work.lastProblemId) ??
    unsolved.find((p) => started.has(p.id)) ??
    unsolved[0];
  const nextIsStarted = next && started.has(next.id);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
        {solvedCount === PROBLEMS.length
          ? `All ${PROBLEMS.length} problems solved`
          : `${solvedCount} of ${PROBLEMS.length} problems solved`}
      </h1>
      <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3">
        {DIFFICULTIES.map((difficulty) => {
          const all = problemsOf(difficulty);
          const done = all.filter((p) => solved[p.id]).length;
          return (
            <div key={difficulty} className="col-span-3 grid grid-cols-subgrid items-center">
              <dt>{difficulty}</dt>
              <dd aria-hidden className="flex gap-0.5">
                {all.map((p, i) => (
                  <span
                    key={p.id}
                    className={cn(
                      'h-2 flex-1 first:rounded-l-full last:rounded-r-full',
                      i < done
                        ? 'bg-solved'
                        : 'bg-[color-mix(in_srgb,var(--solved)_20%,var(--background))]'
                    )}
                  />
                ))}
              </dd>
              <dd className="text-right font-semibold tabular-nums">
                {done} of {all.length}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="text-muted-foreground mt-5 sm:text-lg">
        {minutesUsed > 0 && `You’ve talked with ${APP_NAME} for ${minutesUsed} min. `}
        {balance > 0
          ? `You have ${balance} min of calls left.`
          : `You have no minutes left for calls${chatReady ? `, but you can still write to ${APP_NAME}` : ''}.`}
      </p>

      {next && (
        <section className="bg-card border-border mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-5 sm:p-6">
          <div>
            <h2 className="text-muted-foreground text-sm">
              {nextIsStarted ? 'Carry on with' : 'Up next'}
            </h2>
            <p className="text-lg leading-snug font-semibold">{next.title}</p>
          </div>
          <Button asChild className="h-10">
            <Link href={`/practice?problem=${next.id}`}>
              {nextIsStarted ? 'Open my code' : 'Start this problem'}
            </Link>
          </Button>
        </section>
      )}

      {DIFFICULTIES.map((difficulty) => (
        <section key={difficulty} className="mt-12">
          <h2 className="font-display text-2xl font-bold">{difficulty}</h2>
          <ul className="border-border mt-4 border-b">
            {problemsOf(difficulty).map((p) => {
              const solvedAt = solved[p.id];
              return (
                <li key={p.id} className="border-border border-t">
                  <Link
                    href={`/practice?problem=${p.id}`}
                    className="group flex items-center gap-3 py-3.5"
                  >
                    {solved[p.id] ? (
                      <CheckCircleIcon weight="fill" className="text-solved size-5 shrink-0" />
                    ) : (
                      <CircleIcon className="text-input size-5 shrink-0" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold underline-offset-4 group-hover:underline">
                        {p.title}
                      </span>
                      <span className="text-muted-foreground text-sm">{p.topic}</span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 text-sm',
                        solved[p.id] ? 'text-voice-ink' : 'text-muted-foreground'
                      )}
                    >
                      {solvedAt ? (
                        <>
                          Solved <LocalDate iso={solvedAt} />
                        </>
                      ) : started.has(p.id) ? (
                        'Started'
                      ) : (
                        'Not started'
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="text-muted-foreground mt-6 text-sm">
        Your code and progress are saved to your account.
      </p>
    </main>
  );
}
