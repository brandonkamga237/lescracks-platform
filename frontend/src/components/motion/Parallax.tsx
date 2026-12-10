import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from 'framer-motion';

import { EASE, REVEAL_VIEWPORT } from '@/lib/motion';

// The mask reaches past the image so that, once open, its drift, tilt and float are never cut.
const MASK: Variants = {
  closed: { clipPath: 'inset(130% -40% -40% -40%)', scale: 1.18 },
  open: { clipPath: 'inset(-40% -40% -40% -40%)', scale: 1 },
};

interface ParallaxImageProps {
  src: string;
  /** Resting tilt in degrees; the scroll turns it six degrees either way. */
  rotate?: number;
  className?: string;
}

/** A decorative image that rises out of a mask on arrival, then drifts against the scroll and floats in place. */
export function ParallaxImage({ src, rotate = 0, className = '' }: ParallaxImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const turn = useTransform(scrollYProgress, [0, 1], [rotate - 6, rotate + 6]);
  // The mask sits on an inner span: a fully clipped element is never seen by the observer that would open it.
  return (
    <motion.span className="inline-block" initial={reduced ? false : 'closed'} whileInView="open" viewport={REVEAL_VIEWPORT}>
      <motion.span className="inline-block" variants={MASK} transition={{ duration: 1.2, ease: EASE }}>
        <motion.img
          ref={ref}
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          style={reduced ? { rotate } : { y, rotate: turn }}
          className={`pointer-events-none select-none animate-float motion-reduce:animate-none ${className}`}
        />
      </motion.span>
    </motion.span>
  );
}
