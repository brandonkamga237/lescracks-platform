import { useCallback, useState } from 'react';

const PREFIX = 'lc:dismissed:';

function read(key: string): boolean {
  try {
    return window.localStorage.getItem(PREFIX + key) === '1';
  } catch {
    return false;
  }
}

/**
 * Whether the reader closed a piece of interface for good. The key says exactly what was closed
 * (a banner for one event, in one state), so a different event or state comes back on its own.
 * Where storage is blocked the choice still holds until the page is reloaded.
 */
export function useDismissed(key: string): [dismissed: boolean, dismiss: () => void] {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const dismissed = closed[key] ?? read(key);

  const dismiss = useCallback(() => {
    setClosed((current) => ({ ...current, [key]: true }));
    try {
      window.localStorage.setItem(PREFIX + key, '1');
    } catch {
      // Storage blocked: the in-memory choice above is all there is.
    }
  }, [key]);

  return [dismissed, dismiss];
}
