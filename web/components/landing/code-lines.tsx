import { cn } from '@/lib/shadcn/utils';

interface CodeLinesProps {
  lines: string[];
  /** Marked by the mentor, with an optional note behind the code. */
  highlight?: { line: number; note?: string };
  /** One line that the mentor suggests. */
  ghost?: { line: number; code: string };
  /** A line that the student has just typed. */
  typed?: number;
  /** Smaller on phones, so that the lines fit without scrolling. */
  small?: boolean;
}

/** An editor for show: the marks look like the ones in the real one. */
export function CodeLines({ lines, highlight, ghost, typed, small }: CodeLinesProps) {
  return (
    <div
      className={cn(
        'overflow-x-auto py-4 font-mono leading-6 sm:text-sm sm:leading-7',
        small ? 'text-[11px]' : 'text-[13px]'
      )}
    >
      <div className="w-max min-w-full">
        {lines.map((text, i) => {
          const line = i + 1;
          const suggested = ghost?.line === line ? ghost.code : null;
          const marked = highlight?.line === line;
          return (
            <div
              key={line}
              className={cn(
                'flex border-l-4 border-transparent pr-3 transition-colors duration-300 sm:pr-5',
                marked && 'border-voice bg-voice/20',
                suggested && 'bg-voice/10'
              )}
            >
              <span
                aria-hidden
                className="text-muted-foreground w-8 shrink-0 pr-3 text-right sm:w-10 sm:pr-4"
              >
                {line}
              </span>
              <code
                key={typed === line ? 'typed' : 'code'}
                className={cn(
                  'whitespace-pre',
                  suggested && 'text-voice-ink hint-in italic',
                  typed === line && 'typed-line'
                )}
              >
                {suggested ?? (text || ' ')}
                {suggested && (
                  <span className="text-muted-foreground not-italic">{'   ⇥ Tab'}</span>
                )}
              </code>
              {marked && highlight.note && (
                <span className="text-voice-ink hint-in hidden pl-4 whitespace-pre italic sm:inline">
                  {highlight.note}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
