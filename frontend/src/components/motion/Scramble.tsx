import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

import { REVEAL_VIEWPORT } from '@/lib/motion';

const GLYPHS = '01<>/{}[]=+*#_ABCDEFGHJKLMNPRSTUVXYZ';
const DURATION = 900;

interface ScrambleProps {
  text: string;
  className?: string;
}

/** A label that decodes itself, letter by letter, the first time it scrolls into view. */
export function Scramble({ text, className }: ScrambleProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, REVEAL_VIEWPORT);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (!inView || reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const settled = Math.floor(((now - start) / DURATION) * text.length);
      setShown(
        text
          .split('')
          .map((char, index) => (index < settled || char === ' ' ? char : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(''),
      );
      if (settled < text.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, text]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      {/* Before it is reached the label is hidden, so the decoding is what shows it. */}
      <span aria-hidden="true" className={inView || reduced ? undefined : 'invisible'}>{shown}</span>
    </span>
  );
}
