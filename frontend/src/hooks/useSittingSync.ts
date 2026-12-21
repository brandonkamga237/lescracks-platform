import { useCallback, useEffect, useRef, useState } from 'react';

import type { Answer } from '@/lib/examSession';
import { api } from '@/services/api';

export type SaveState = 'saved' | 'saving' | 'failed';

const DELAY = 800;
const RETRY = 5000;

/**
 * Sends each answer to the server soon after it changes, one request per question, and tries again
 * when it fails. The sheet shows the state; leaving with something unsent asks first.
 */
export function useSittingSync(slug: string) {
  const [state, setState] = useState<SaveState>('saved');
  const pending = useRef(new Map<string, Answer>());
  const timer = useRef<number | undefined>(undefined);
  // A flush schedules the next one, which cannot name itself while it is being defined.
  const again = useRef<() => void>(() => undefined);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const batch = [...pending.current.entries()];
    pending.current.clear();
    if (batch.length === 0) { setState('saved'); return; }
    setState('saving');
    let failed = false;
    await Promise.all(batch.map(async ([blockId, answer]) => {
      try {
        await api.saveExamAnswer(slug, blockId, answer);
      } catch {
        failed = true;
        // A newer answer typed meanwhile wins over the one that failed.
        if (!pending.current.has(blockId)) pending.current.set(blockId, answer);
      }
    }));
    if (failed) {
      setState('failed');
      timer.current = window.setTimeout(() => again.current(), RETRY);
    } else if (pending.current.size > 0) {
      timer.current = window.setTimeout(() => again.current(), DELAY);
    } else {
      setState('saved');
    }
  }, [slug]);

  useEffect(() => { again.current = () => void flush(); }, [flush]);

  const save = useCallback((blockId: string, answer: Answer) => {
    pending.current.set(blockId, answer);
    setState('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), DELAY);
  }, [flush]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (pending.current.size > 0) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      void flush();
    };
  }, [flush]);

  return { state, save, flush };
}
