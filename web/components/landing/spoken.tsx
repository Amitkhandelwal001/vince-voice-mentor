import { Fragment } from 'react';

const WORD_MS = 110;

/**
 * Text that arrives word by word, as in the transcript of a call. The whole text is there
 * from the start for screen readers. Give it a new `key` to say something new.
 */
export function Spoken({ text }: { text: string }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      <span className="spoken-word" style={{ animationDelay: `${i * WORD_MS}ms` }}>
        {word}
      </span>{' '}
    </Fragment>
  ));
}
