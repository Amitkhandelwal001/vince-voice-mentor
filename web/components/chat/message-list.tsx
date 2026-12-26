'use client';

import { type ReactNode, memo, useEffect, useRef } from 'react';
import { RichText } from '@/components/ui/rich-text';
import { APP_NAME } from '@/lib/brand';
import type { ChatMessage } from '@/lib/mentor/protocol';
import { cn } from '@/lib/shadcn/utils';

/** How far from the end the reader may be and still be carried along, in pixels. */
const NEAR_END = 80;

export interface ListedMessage {
  id: string;
  /** `page` is a note between the messages. */
  role: ChatMessage['role'] | 'page';
  text: string;
}

interface MessageListProps {
  label: string;
  messages: ListedMessage[];
  thinking: boolean;
  /** Shown after the messages, for example an error. */
  children?: ReactNode;
}

/** Redrawn only when it changes: during a call the list changes several times a second. */
const Message = memo(function Message({ role, text }: Omit<ListedMessage, 'id'>) {
  if (role === 'page') {
    return (
      <p className="text-muted-foreground flex items-center gap-3 text-xs">
        <span aria-hidden className="bg-border h-px flex-1" />
        {text}
        <span aria-hidden className="bg-border h-px flex-1" />
      </p>
    );
  }
  const mine = role === 'student';
  return (
    <p
      className={cn(
        'w-fit max-w-[92%] break-words whitespace-pre-wrap',
        mine ? 'bg-muted ml-auto rounded-lg px-3 py-2' : 'border-voice border-l-2 pl-3'
      )}
    >
      <span className="sr-only">{mine ? 'You' : APP_NAME}: </span>
      {mine ? text : <RichText text={text} />}
    </p>
  );
});

/** What was said or written. It follows the end, unless the student has scrolled up. */
export function MessageList({ label, messages, thinking, children }: MessageListProps) {
  const box = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const last = messages.at(-1);
  const lastIsMine = last?.role === 'student';

  useEffect(() => {
    if (lastIsMine) follow.current = true;
    if (follow.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [last?.id, last?.text, lastIsMine, thinking]);

  return (
    <div
      ref={box}
      role="log"
      aria-label={label}
      onScroll={({ currentTarget: el }) => {
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_END;
      }}
      className="h-full space-y-4 overflow-y-auto p-4 text-sm leading-6"
    >
      {messages.map(({ id, role, text }) => (
        <Message key={id} role={role} text={text} />
      ))}
      {thinking && (
        <p role="status" className="text-muted-foreground border-voice border-l-2 pl-3">
          Thinking…
        </p>
      )}
      {children}
    </div>
  );
}
