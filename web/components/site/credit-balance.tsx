import { cn } from '@/lib/shadcn/utils';

interface CreditBalanceProps {
  balance: number;
  /** During a call the current minute is already paid, so 0 left means the last minute. */
  onCall?: boolean;
}

export function CreditBalance({ balance, onCall = false }: CreditBalanceProps) {
  return (
    <span
      className={cn(
        'text-sm whitespace-nowrap tabular-nums',
        balance < 1 ? 'text-voice-ink font-semibold' : 'text-muted-foreground'
      )}
    >
      {onCall && balance < 1 ? 'Last minute' : `${balance} min left`}
    </span>
  );
}
