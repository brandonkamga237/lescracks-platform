import { useCallback, useState } from 'react';

const PREFIX = 'lc:ui:';

function read<T extends string>(key: string, options: readonly T[], fallback: T): T {
  try {
    const value = window.localStorage.getItem(PREFIX + key) as T | null;
    return value && options.includes(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/**
 * One choice among a few that the reader keeps from one visit to the next. Where storage is
 * blocked the choice holds until the page is reloaded.
 */
export function useStoredChoice<T extends string>(key: string, options: readonly T[], fallback: T): [value: T, set: (value: T) => void] {
  const [value, setValue] = useState(() => read(key, options, fallback));

  const set = useCallback((next: T) => {
    setValue(next);
    try {
      window.localStorage.setItem(PREFIX + key, next);
    } catch {
      // Storage blocked: the in-memory value is all there is.
    }
  }, [key]);

  return [value, set];
}
