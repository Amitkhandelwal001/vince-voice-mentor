'use client';

import { type FormEvent, useState } from 'react';
import { PaperPlaneRightIcon, StopIcon } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';

interface MessageFormProps {
  placeholder: string;
  maxLength?: number;
  busy: boolean;
  /** Returns false if the text didn't go out. Then the student gets it back. */
  onSend: (text: string) => boolean | Promise<boolean>;
  /** With this, the button stops the answer while busy. */
  onStop?: () => void;
}

export function MessageForm({ placeholder, maxLength, busy, onSend, onStop }: MessageFormProps) {
  const [text, setText] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText('');
    if (!(await onSend(message))) setText((now) => now || message);
  };

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Message"
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        className="bg-card border-input placeholder:text-muted-foreground h-9 min-w-0 flex-1 rounded-md border px-3 text-sm"
      />
      {busy && onStop ? (
        <Button type="button" variant="secondary" size="icon" aria-label="Stop" onClick={onStop}>
          <StopIcon weight="fill" />
        </Button>
      ) : (
        <Button
          type="submit"
          variant="secondary"
          size="icon"
          aria-label="Send"
          disabled={busy || !text.trim()}
        >
          <PaperPlaneRightIcon weight="fill" />
        </Button>
      )}
    </form>
  );
}
