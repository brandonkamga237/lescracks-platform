import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

import { cn } from '@/lib/utils';

interface DrawLineProps {
  /** Colour and position classes; the line is a hairline across its parent's width. */
  className?: string;
}

/** A rule that draws itself from left to right as it is scrolled to. */
export function DrawLine({ className }: DrawLineProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.5'] });
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return <motion.span ref={ref} aria-hidden="true" style={reduced ? undefined : { scaleX }} className={cn('pointer-events-none absolute inset-x-0 h-px origin-left', className)} />;
}
