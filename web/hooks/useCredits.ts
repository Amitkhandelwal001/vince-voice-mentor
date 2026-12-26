'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * The balance on screen. During a call the agent sends the new balance after every
 * minute; when a call ends we ask our server once more. Nothing is decided from it.
 */
export function useCredits(initialBalance: number, connected: boolean) {
  const [balance, setBalance] = useState(initialBalance);
  const wasConnected = useRef(false);

  const refresh = useCallback(async () => {
    const response = await fetch('/api/credits').catch(() => null);
    if (response?.ok) setBalance((await response.json()).balance);
  }, []);

  useEffect(() => {
    if (wasConnected.current && !connected) void refresh();
    wasConnected.current = connected;
  }, [connected, refresh]);

  return { balance, setBalance, refresh };
}
