import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { stepFrom, type Step } from '@/lib/wander';

/** Before he shows up: the page is read first. */
const ENTRANCE = 3500;

interface Walker {
  walk: () => void;
  halt: (milliseconds: number) => void;
}

/**
 * Drives a figure along a track: it enters from the left, walks a little, stops, looks around, and
 * sets off again. `call` makes it move at once, `halt` keeps it where it is for a while. The figure
 * is the first child of the track.
 */
export function useWander(track: RefObject<HTMLElement | null>, active: boolean): Step & { call: () => void; halt: (milliseconds: number) => void } {
  const [step, setStep] = useState<Step>({ x: -0.15, facing: 1, walking: false, duration: 0 });
  const current = useRef<Step>({ x: -0.15, facing: 1, walking: false, duration: 0 });
  const walker = useRef<Walker | null>(null);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const later = (task: () => void, wait: number) => { window.clearTimeout(timer); timer = window.setTimeout(task, wait); };
    const move = (next: Step) => { current.current = next; setStep(next); };

    /** Stops him where he really is on screen, halfway through a walk. */
    const stand = () => {
      const ground = track.current;
      const figure = ground?.firstElementChild;
      if (!ground || !figure || !current.current.walking) return;
      const from = ground.getBoundingClientRect();
      move({ ...current.current, x: (figure.getBoundingClientRect().left - from.left) / from.width, walking: false, duration: 0 });
    };

    const walk = () => {
      stand();
      const next = stepFrom(current.current.x, track.current?.clientWidth ?? window.innerWidth, Math.random(), Math.random());
      move(next);
      later(() => { move({ ...next, walking: false }); later(walk, 5000 + Math.random() * 7000); }, next.duration);
    };

    // Asked for less motion: he is simply there, and does not wander.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timer = window.setTimeout(() => move({ x: 0.05, facing: 1, walking: false, duration: 0 }), ENTRANCE);
      return () => window.clearTimeout(timer);
    }

    walker.current = { walk, halt: (milliseconds) => { stand(); later(walk, milliseconds); } };
    later(walk, current.current.x < 0 ? ENTRANCE : 1200);
    return () => { stand(); window.clearTimeout(timer); walker.current = null; };
  }, [active, track]);

  const call = useCallback(() => walker.current?.walk(), []);
  const halt = useCallback((milliseconds: number) => walker.current?.halt(milliseconds), []);
  return { ...step, call, halt };
}
