import { useSyncExternalStore } from 'react';

import { THEME_KEY, THEME_PREFERENCES, type ThemePreference } from '@/lib/theme';

const listeners = new Set<() => void>();
// Kept here too, so the choice holds for the visit where storage is blocked.
let chosen: ThemePreference | null = null;

function read(): ThemePreference {
  if (chosen) return chosen;
  try {
    const stored = window.localStorage.getItem(THEME_KEY) as ThemePreference | null;
    return stored && THEME_PREFERENCES.includes(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

function choose(preference: ThemePreference) {
  chosen = preference;
  try {
    window.localStorage.setItem(THEME_KEY, preference);
  } catch {
    // Storage blocked: the in-memory value is all there is.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** The reader's theme choice, the same wherever it is shown. */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  return [useSyncExternalStore(subscribe, read), choose];
}
