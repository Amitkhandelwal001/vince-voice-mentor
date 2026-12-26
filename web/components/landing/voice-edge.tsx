import { cn } from '@/lib/shadcn/utils';

/**
 * Louder and quieter, as in a sentence. Worked out from the position and not random, so that
 * the server and the browser draw the same bars.
 */
const BARS = Array.from({ length: 64 }, (_, i) => ({
  height: `${Math.round(30 + 70 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23 + 0.6)))}%`,
  animationDuration: `${420 + ((i * 137) % 260)}ms`,
  animationDelay: `-${(i * 83) % 600}ms`,
}));

/** The edge between two sections, drawn as the mentor's voice. It moves by CSS alone. */
export function VoiceEdge({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      // One pixel over the next section, or a thin line shows between the two.
      className={cn(
        'voice-edge relative -mb-px flex h-14 items-end gap-1 sm:h-24 sm:gap-1.5',
        className
      )}
    >
      {BARS.map((style, i) => (
        <span
          key={i}
          style={style}
          className={cn('flex-1 rounded-t-[2px] bg-current', i % 2 === 1 && 'hidden sm:block')}
        />
      ))}
    </div>
  );
}
