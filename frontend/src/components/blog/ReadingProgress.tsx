import type { RefObject } from 'react';
import { motion, useScroll } from 'framer-motion';

interface ReadingProgressProps {
  /** The text being read: the bar fills from its first line to its last, comments excluded. */
  target: RefObject<HTMLElement>;
}

export default function ReadingProgress({ target }: ReadingProgressProps) {
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end end'] });

  return (
    <motion.div aria-hidden style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-gold-400" />
  );
}
