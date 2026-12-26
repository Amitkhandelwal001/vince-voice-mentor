import { WarningIcon } from '@phosphor-icons/react/dist/ssr';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';

const ROWS = [
  { name: 'Accuracy', what: 'how much of its job the code does right', good: 3, of: 4 },
  { name: 'Problems', what: 'bugs and security holes, with the line', serious: 1 },
  { name: 'Tests', what: `written by ${APP_NAME}, and run on JavaScript code`, good: 4, of: 5 },
  { name: 'Optimization', what: 'speed, memory and needless work', good: 4, of: 4 },
];

/** What a check of your own code looks like. The numbers are an example. */
export function SampleCheck() {
  return (
    <figure className="bg-card rounded-lg border p-5 sm:p-7">
      <figcaption className="text-muted-foreground text-sm">An example result</figcaption>
      <dl className="mt-2">
        {ROWS.map(({ name, what, good = 0, of = 0, serious }) => (
          <div
            key={name}
            className="border-border grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-t py-4 first:border-t-0"
          >
            <dt>
              <span className="font-semibold sm:text-lg">{name}</span>
              <span className="text-muted-foreground block text-sm">{what}</span>
            </dt>
            <dd className="flex items-center gap-1.5 font-semibold tabular-nums sm:text-lg">
              {serious && <WarningIcon aria-hidden weight="fill" className="text-fail size-4" />}
              {serious ? `${serious} serious` : `${good} of ${of}`}
            </dd>
            <dd aria-hidden className="grow-right col-span-2 mt-3 flex gap-0.5">
              {serious ? (
                <span className="bg-fail h-2.5 w-7 rounded-full" />
              ) : (
                Array.from({ length: of }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-2.5 flex-1 first:rounded-l-full last:rounded-r-full',
                      i < good
                        ? 'bg-pass'
                        : 'bg-[color-mix(in_srgb,var(--pass)_22%,var(--background))]'
                    )}
                  />
                ))
              )}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
