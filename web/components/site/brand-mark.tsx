import { cn } from '@/lib/shadcn/utils';

interface BrandMarkProps {
  /** How many of the four bars are lit. */
  level?: number;
  /** `current` uses the text colour, for a mark on orange. */
  tone?: 'voice' | 'current';
  className?: string;
}

/** Four climbing bars: the level of a voice, and the four rungs of the hint ladder. */
export function BrandMark({ level = 4, tone = 'voice', className }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 22 20" aria-hidden className={cn('h-5 w-auto shrink-0', className)}>
      {[6, 10, 15, 20].map((height, i) => (
        <rect
          key={height}
          x={i * 6}
          y={20 - height}
          width={4}
          height={height}
          rx={1.25}
          className={cn(
            'transition-[fill] duration-200',
            i >= level ? 'fill-input' : tone === 'voice' ? 'fill-voice' : 'fill-current'
          )}
        />
      ))}
    </svg>
  );
}
