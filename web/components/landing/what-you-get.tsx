import type { CSSProperties } from 'react';
import { CHAT_MESSAGES_PER_DAY, REVIEWS_PER_DAY, SIGNUP_BONUS } from '@/lib/limits';
import { PROBLEMS } from '@/lib/problems';

const BARS = [
  {
    count: SIGNUP_BONUS,
    what: `${SIGNUP_BONUS === 1 ? 'minute' : 'minutes'} of calls when you sign up`,
  },
  { count: REVIEWS_PER_DAY, what: 'checks of your own code, every day' },
  { count: PROBLEMS.length, what: 'problems to practise on, with tests' },
  { count: CHAT_MESSAGES_PER_DAY, what: 'chat messages a day, once the minutes are gone' },
].sort((a, b) => a.count - b.count);
const TALLEST = Math.max(...BARS.map((bar) => bar.count));
/** The part of a column that its bar may fill. The rest is for the number on top. */
const ROOM = 0.78;

/** Our mark, four climbing bars, made of what an account holds. */
export function WhatYouGet() {
  return (
    <ul className="mt-10 grid grid-cols-4 items-end gap-2 sm:gap-5">
      {BARS.map(({ count, what }, i) => (
        <li key={what} className="contents">
          <div
            className="bar-column row-start-1 flex h-(--column) flex-col justify-end [--column:16rem] sm:[--column:26rem]"
            style={
              {
                '--bar': `calc(var(--column) * ${(count / TALLEST) * ROOM})`,
                '--turn': i,
              } as CSSProperties
            }
          >
            <p className="font-display text-4xl leading-none font-extrabold tracking-tight tabular-nums sm:text-7xl">
              {count}
            </p>
            <div
              aria-hidden
              className="bg-voice mt-2 h-(--bar) shrink-0 rounded-md sm:mt-4 sm:rounded-xl"
            />
          </div>
          <p className="text-muted-foreground row-start-2 mt-2 self-start text-xs leading-snug text-pretty sm:mt-3 sm:text-lg">
            {what}
          </p>
        </li>
      ))}
    </ul>
  );
}
