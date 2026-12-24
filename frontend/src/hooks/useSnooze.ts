import { useState } from 'react';

import { useSession } from '@/hooks/useSession';
import { isSnoozed, SNOOZE_DAYS, snoozeKey, snoozeUntil } from '@/lib/snooze';

function stored(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

/**
 * An announcement the member can close for a few days; it then comes back by itself. The name says
 * what is announced: a new course or a new date is another name, so it shows even if the last was closed.
 */
export function useSnooze(name: string, days = SNOOZE_DAYS): [hidden: boolean, hide: () => void] {
  const { user } = useSession();
  const key = snoozeKey(user?.id, name);
  const [now] = useState(() => Date.now());
  const [closed, setClosed] = useState<string | null>(null);

  function hide() {
    setClosed(key);
    // Storage blocked: the announcement stays away until the page is opened again.
    try { window.localStorage.setItem(key, snoozeUntil(Date.now(), days)); } catch { /* nothing else to do */ }
  }

  return [closed === key || isSnoozed(stored(key), now), hide];
}
