'use client';

import { useEffect, useState } from 'react';

/** Time on this call. Only for show: the server counts the minutes. */
export function CallTimer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);

  return (
    <span role="timer" className="hidden font-mono text-sm tabular-nums sm:inline">
      <span className="sr-only">Time on this call: </span>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}
