import { Fragment, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

import type { TextPart } from '@/components/motion/SplitText';

interface WordProps {
  progress: MotionValue<number>;
  range: [number, number];
  still: boolean;
  children: ReactNode;
}

function Word({ progress, range, still, children }: WordProps) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  const y = useTransform(progress, range, ['0.22em', '0em']);
  return <motion.span style={still ? undefined : { opacity, y }} className="inline-block">{children}</motion.span>;
}

interface ScrubTextProps {
  parts: TextPart[];
  id?: string;
  className?: string;
}

/** A heading whose words light up one after the other as it scrolls up the screen, and dim again on the way back. */
export function ScrubText({ parts, id, className }: ScrubTextProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const still = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'start 0.45'] });
  const runs = parts.map((part) => (typeof part === 'string' ? { text: part, className: undefined } : part));
  const total = runs.reduce((count, run) => count + run.text.split(/\s+/).filter(Boolean).length, 0);
  let index = 0;

  return (
    <h2 ref={ref} id={id} className={className}>
      {runs.map((run, runIndex) => (
        <span key={runIndex} className={run.className}>
          {run.text.split(/\s+/).filter(Boolean).map((word) => {
            const at = index++;
            return (
              <Fragment key={at}>
                <Word progress={scrollYProgress} range={[at / total, (at + 1) / total]} still={still}>{word}</Word>{' '}
              </Fragment>
            );
          })}
        </span>
      ))}
    </h2>
  );
}
