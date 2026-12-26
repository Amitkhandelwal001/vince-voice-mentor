'use client';

import { useEffect, useState } from 'react';

const format = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone });

/** The date in the reader's own time zone, which the server doesn't know. */
export function LocalDate({ iso }: { iso: string }) {
  const [text, setText] = useState(() => format(iso, 'UTC'));
  useEffect(() => setText(format(iso)), [iso]);
  return <time dateTime={iso}>{text}</time>;
}
