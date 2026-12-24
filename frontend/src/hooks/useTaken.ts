import { useCallback, useState } from 'react';

const KEY = 'lc:ui:surprise-taken';

function read(): number[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((id): id is number => typeof id === 'number') : [];
  } catch { return []; }
}

/** What this browser already took, so that nobody takes the same thing twice without knowing. */
export function useTaken(): [taken: ReadonlySet<number>, add: (ids: number[]) => void] {
  const [taken, setTaken] = useState<ReadonlySet<number>>(() => new Set(read()));
  const add = useCallback((ids: number[]) => setTaken((before) => {
    const after = new Set([...before, ...ids]);
    try { window.localStorage.setItem(KEY, JSON.stringify([...after])); } catch { /* remembered until the page is closed */ }
    return after;
  }), []);
  return [taken, add];
}
