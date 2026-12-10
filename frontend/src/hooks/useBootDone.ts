import { useSyncExternalStore } from 'react';

export const BOOT_DONE_EVENT = 'lescracks:boot-done';

function bootIsOver(): boolean {
  const loader = document.getElementById('boot-loader');
  return !loader || loader.classList.contains('is-done');
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(BOOT_DONE_EVENT, onChange);
  return () => window.removeEventListener(BOOT_DONE_EVENT, onChange);
}

/** True once the loading screen starts leaving, so an entrance plays where it can be seen. */
export function useBootDone(): boolean {
  return useSyncExternalStore(subscribe, bootIsOver, () => true);
}
