import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

type ScrollOffset = NonNullable<NonNullable<Parameters<typeof useScroll>[0]>['offset']>;
type Span = [number, number];

interface DriftProps {
  children: ReactNode;
  className?: string;
  /** Pixels, from where the element enters to where it settles. */
  x?: Span;
  y?: Span;
  scale?: Span;
  rotate?: Span;
  opacity?: Span;
  /** When the travel starts and ends; by default from entering the screen to 40% above its bottom. */
  offset?: ScrollOffset;
}

const STILL: Span = [0, 0];

/** Moves what it wraps in step with the scroll, so the page reads like a timeline being scrubbed. */
export function Drift({ children, className, x = STILL, y = STILL, scale = [1, 1], rotate = STILL, opacity = [1, 1], offset = ['start end', 'start 0.6'] }: DriftProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset });
  const style = {
    x: useTransform(scrollYProgress, [0, 1], x),
    y: useTransform(scrollYProgress, [0, 1], y),
    scale: useTransform(scrollYProgress, [0, 1], scale),
    rotate: useTransform(scrollYProgress, [0, 1], rotate),
    opacity: useTransform(scrollYProgress, [0, 1], opacity),
  };
  return <motion.div ref={ref} style={reduced ? undefined : style} className={className}>{children}</motion.div>;
}
