import { useCallback, useEffect, useRef, useState } from 'react';

import { untilNextPhase } from '@/lib/surprise';
import { api } from '@/services/api';
import type { SurprisePhase } from '@/services/types';

/** Asked again this often: a computer that sleeps stops the monotonic clock too. */
const RESYNC = 5 * 60_000;

export interface SurpriseMoment {
  phase: SurprisePhase;
  /** Milliseconds before the next change of phase, right now. */
  left: () => number;
}

/**
 * Where the event stands, according to the server alone. The browser only measures the time that
 * went by since the answer, on a clock nobody can set, and asks again when the wait is over: the
 * phase never changes here on its own. Null until the first answer, and as long as there is none.
 */
export function useSurprise(): { moment: SurpriseMoment | null; failed: boolean; refresh: () => void } {
  const [moment, setMoment] = useState<SurpriseMoment | null>(null);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);
  const alive = useRef(true);
  const asking = useRef(false);

  const refresh = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    const sent = performance.now();
    try {
      const status = await api.surprise();
      const received = performance.now();
      if (!alive.current) return;
      // The answer was written about halfway through the round trip.
      const at = (sent + received) / 2;
      const left = untilNextPhase(status);
      setMoment({ phase: status.phase, left: () => Math.max(0, left - (performance.now() - at)) });
      setFailed(false);
    } catch {
      if (alive.current) setFailed(true);
    } finally {
      asking.current = false;
      if (alive.current) setAsked((count) => count + 1);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const back = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', back);
    return () => { alive.current = false; document.removeEventListener('visibilitychange', back); };
  }, [refresh]);

  useEffect(() => {
    if (moment?.phase === 'AFTER') return;
    if (asked === 0) return;
    // Everyone waits for the same second: a little spread keeps them from all knocking at once.
    const wait = moment ? Math.min(RESYNC, moment.left() + 150 + Math.random() * 850) : 30_000;
    const timer = window.setTimeout(() => void refresh(), wait);
    return () => window.clearTimeout(timer);
  }, [moment, asked, refresh]);

  return { moment, failed, refresh: () => void refresh() };
}

/** The time left, ticking every second. */
export function useTimeLeft(moment: SurpriseMoment): number {
  const [left, setLeft] = useState(moment.left);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const now = moment.left();
      setLeft(now);
      // Aligned on the change of second, so that no digit is skipped or shown twice.
      if (now > 0) timer = window.setTimeout(tick, (now % 1000) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [moment]);
  return left;
}
