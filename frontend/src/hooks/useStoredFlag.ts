import { useCallback, useState } from 'react';

const PREFIX = 'lc:ui:';

function read(key: string, fallback: boolean): boolean {
  try {
    const value = window.localStorage.getItem(PREFIX + key);
    return value === null ? fallback : value === '1';
  } catch {
    return fallback;
  }
}

/**
 * An on/off choice about the layout (a panel open or folded) that the reader keeps from one
 * visit to the next. Where storage is blocked the choice holds until the page is reloaded.
 */
export function useStoredFlag(key: string, fallback: boolean): [value: boolean, set: (value: boolean) => void, toggle: () => void] {
  const [value, setValue] = useState(() => read(key, fallback));

  const set = useCallback((next: boolean) => {
    setValue(next);
    try {
      window.localStorage.setItem(PREFIX + key, next ? '1' : '0');
    } catch {
      // Storage blocked: the in-memory value is all there is.
    }
  }, [key]);

  const toggle = useCallback(() => set(!value), [set, value]);
  return [value, set, toggle];
}
