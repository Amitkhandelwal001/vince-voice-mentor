'use client';

import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react/dist/ssr';
import { LANGUAGES, type LanguageId } from '@/lib/review';
import { cn } from '@/lib/shadcn/utils';

/** How long a pause may be while typing the start of a name, in milliseconds. */
const TYPING_PAUSE = 700;

/** The first option gives the choice back to us. */
const OPTIONS = [{ id: null, label: 'Detect for me', ext: '' }, ...LANGUAGES];

interface LanguagePickerProps {
  /** What the student picked, or null while we guess from the code. */
  chosen: LanguageId | null;
  guessed: LanguageId;
  /** False while there is no code to guess from. */
  hasCode: boolean;
  onChange: (language: LanguageId | null) => void;
}

/**
 * The language of the student's code. The focus stays on the button, and the option that the
 * keys are on is announced from there: the "select-only combobox" pattern.
 */
export function LanguagePicker({ chosen, guessed, hasCode, onChange }: LanguagePickerProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const typed = useRef({ text: '', at: 0 });
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;

  const guessedLabel = LANGUAGES.find((l) => l.id === guessed)?.label;
  const label = LANGUAGES.find((l) => l.id === (chosen ?? guessed))?.label;
  const selected = OPTIONS.findIndex((o) => o.id === chosen);

  const show = () => {
    setActive(selected);
    setOpen(true);
  };
  const pick = (index: number) => {
    onChange(OPTIONS[index].id);
    setOpen(false);
  };

  /** Jumps to the language whose name starts with what was just typed. */
  const jumpTo = (key: string) => {
    const now = Date.now();
    const before = now - typed.current.at < TYPING_PAUSE ? typed.current.text : '';
    typed.current = { text: before + key.toLowerCase(), at: now };
    const match = OPTIONS.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
    if (match >= 0) setActive(match);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    const isLetter = key.length === 1 && key !== ' ' && !event.metaKey && !event.ctrlKey;
    if (key === 'Tab') return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key) || isLetter) {
        event.preventDefault();
        show();
        if (isLetter) jumpTo(key);
      }
      return;
    }
    const last = OPTIONS.length - 1;
    if (key === 'ArrowDown') setActive(Math.min(active + 1, last));
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(last);
    else if (key === 'Enter' || key === ' ') pick(active);
    else if (key === 'Escape') setOpen(false);
    else if (isLetter) jumpTo(key);
    else return;
    event.preventDefault();
  };

  return (
    <div className="relative">
      <button
        type="button"
        role="combobox"
        aria-label="Language"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={(event) => {
          // Safari doesn't focus a button on a click, and the keys need it.
          event.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={cn(
          'bg-background hover:bg-accent flex h-8 items-center gap-2 rounded-md border pr-2 pl-3 text-sm transition-colors',
          open ? 'border-voice' : 'border-input'
        )}
      >
        <span className="font-medium">{label}</span>
        {chosen === null && hasCode && (
          <span className="text-muted-foreground text-xs">detected</span>
        )}
        <CaretDownIcon
          aria-hidden
          className={cn(
            'text-muted-foreground size-3.5 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      <ul
        id={listId}
        role="listbox"
        aria-label="Language"
        hidden={!open}
        // Keeps the focus on the button, so that a click on an option isn't a blur first.
        onMouseDown={(event) => event.preventDefault()}
        className="bg-card border-input animate-in fade-in-0 slide-in-from-top-1 absolute top-full left-0 z-20 mt-1.5 grid w-[min(22rem,calc(100vw-2.5rem))] grid-flow-col grid-cols-2 grid-rows-[auto_repeat(8,auto)] gap-x-1 rounded-lg border p-1.5 shadow-xl duration-150 [&[hidden]]:hidden"
      >
        {OPTIONS.map((option, i) => (
          <li
            key={option.label}
            id={optionId(i)}
            role="option"
            aria-selected={i === selected}
            onMouseMove={() => i !== active && setActive(i)}
            onClick={() => pick(i)}
            className={cn(
              'flex h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm select-none',
              i === active && 'bg-accent',
              i === selected && 'font-semibold',
              option.id === null && 'border-border col-span-2 mb-1.5'
            )}
          >
            <span>{option.label}</span>
            {option.id === null && hasCode && (
              <span className="text-muted-foreground text-xs font-normal">
                Looks like {guessedLabel}
              </span>
            )}
            {i === selected ? (
              <CheckIcon aria-hidden weight="bold" className="text-voice-ink ml-auto size-4" />
            ) : (
              <span
                aria-hidden
                className="text-muted-foreground ml-auto font-mono text-xs font-normal"
              >
                {option.ext}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
