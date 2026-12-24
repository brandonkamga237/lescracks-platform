import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, useInView, useReducedMotion } from 'framer-motion';

import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { PublicFigures } from '@/services/types';

/** Counts up once, when it comes into view. A screen reader only ever hears the figure itself. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const counting = animate(0, to, { duration: 1.1, ease: [...EASE], onUpdate: (value) => setShown(Math.round(value)) });
    return () => counting.stop();
  }, [seen, still, to]);
  return <span ref={ref} aria-hidden="true">{(still ? to : shown).toLocaleString('fr-FR')}</span>;
}

interface FiguresProps {
  /** Absent while they load: the row keeps its height so the page does not jump. */
  figures?: PublicFigures;
}

/** LesCracks in figures, all counted by the server, zeros included. */
export default function Figures({ figures }: FiguresProps) {
  const lines = [
    { count: figures?.members, one: 'membre', many: 'membres', to: null },
    { count: figures?.articles, one: 'article', many: 'articles', to: '/blog' },
    { count: figures?.courses, one: 'cours', many: 'cours', to: '/cours' },
    { count: figures?.exams, one: 'examen', many: 'examens', to: '/examens' },
  ];

  return (
    <ul aria-label="LesCracks en chiffres" className="grid grid-cols-4 gap-2">
      {lines.map(({ count = 0, one, many, to }) => {
        const content = (
          <>
            <span className="block font-display text-3xl font-bold leading-none tabular-nums tracking-tight text-t1 sm:text-4xl xl:text-5xl">
              <span className="sr-only">{count} </span>
              {count > 0 && <span aria-hidden="true" className="text-gold-ink">+</span>}<Count to={count} />
            </span>
            <span className={cn('mt-2 block text-sm text-t3 sm:text-base', to && 'transition-colors group-hover:text-gold-ink')}>{count > 1 ? many : one}</span>
          </>
        );
        return <li key={one} className={cn(!figures && 'invisible')}>{to ? <Link to={to} className="group block">{content}</Link> : content}</li>;
      })}
    </ul>
  );
}
