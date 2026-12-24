import { useCallback, useEffect, useRef, useState } from 'react';

import { trackSave } from '@/lib/pendingSave';
import { ApiError } from '@/services/http';

export type SaveState = 'saved' | 'pending' | 'saving' | 'failed';

export const SAVE_LABEL: Record<SaveState, string> = {
  saved: 'Enregistré',
  pending: 'Modifications en cours…',
  saving: 'Enregistrement…',
  failed: 'Non enregistré',
};

const DELAY = 1200;

/**
 * What is written is saved on its own, a moment after the last change and on the way out.
 *
 * Saves go one after the other, so an older answer never overwrites a newer state. A refused save is
 * tried again on the next change or by hand, never in a loop. While `ready` says no, nothing is sent.
 */
export function useAutosave<T extends object>(initial: T, send: (value: T) => Promise<void>, ready: (value: T) => boolean = () => true) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<SaveState>('saved');
  const [failure, setFailure] = useState<string | null>(null);

  // What is on screen, how many times it changed and how far the server has caught up.
  const latest = useRef(value);
  const changes = useRef(0);
  const saved = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const calls = useRef({ send, ready });
  calls.current = { send, ready };

  const update = useCallback((patch: Partial<T>) => {
    latest.current = { ...latest.current, ...patch };
    changes.current += 1;
    setValue(latest.current);
    setState('pending');
  }, []);

  /** Resolves to whether everything written is now on the server. */
  const save = useCallback(async () => {
    queue.current = queue.current.then(async () => {
      const upTo = changes.current;
      if (saved.current === upTo || !calls.current.ready(latest.current)) return;
      setState('saving');
      try {
        await calls.current.send(latest.current);
        saved.current = upTo;
        setFailure(null);
        setState(changes.current === upTo ? 'saved' : 'pending');
      } catch (error) {
        setFailure(error instanceof ApiError ? error.message : 'L’enregistrement a échoué. Réessaie.');
        setState('failed');
      }
    });
    trackSave(queue.current);
    await queue.current;
    return saved.current === changes.current;
  }, []);

  /** Takes what the server wrote as the new saved state. */
  const accept = useCallback((patch: Partial<T>) => {
    latest.current = { ...latest.current, ...patch };
    changes.current += 1;
    saved.current = changes.current;
    setValue(latest.current);
    setState('saved');
  }, []);

  useEffect(() => {
    if (saved.current === changes.current) return;
    const timer = window.setTimeout(() => void save(), DELAY);
    return () => window.clearTimeout(timer);
  }, [value, save]);

  // Leaving for another screen saves at once; closing the tab with unsaved work asks first.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (saved.current !== changes.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void save(); };
  }, [save]);

  return { value, update, save, accept, state, failure };
}
