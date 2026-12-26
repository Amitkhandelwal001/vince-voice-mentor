import type { ReactNode } from 'react';
import { APP_NAME } from '@/lib/brand';

interface ConversationProps {
  /** A few words under the name. With `live`, screen readers hear when they change. */
  status: string;
  live?: boolean;
  /** On the right of the header. */
  mark: ReactNode;
  children: ReactNode;
  controls: ReactNode;
}

/** The frame around a call and around the text chat. */
export function Conversation({ status, live, mark, children, controls }: ConversationProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="bg-voice text-voice-foreground flex items-center gap-3 px-4 py-3">
        <div className="flex-1">
          <h2 className="font-display text-lg leading-tight font-bold">{APP_NAME}</h2>
          <p className="text-voice-quiet text-xs" aria-live={live ? 'polite' : undefined}>
            {status}
          </p>
        </div>
        {mark}
      </div>

      <div className="min-h-0 flex-1">{children}</div>

      <div className="border-border border-t p-3">{controls}</div>
    </div>
  );
}
