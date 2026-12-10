import type { ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

interface VelocitySkewProps {
  children: ReactNode;
  className?: string;
  /** The lean in degrees at a fast scroll. */
  max?: number;
}

/** Leans what it wraps in the direction of a fast scroll and lets it spring back upright. */
export function VelocitySkew({ children, className, max = 6 }: VelocitySkewProps) {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const skewX = useTransform(velocity, [-2500, 0, 2500], [max, 0, -max], { clamp: true });
  return <motion.div style={reduced ? undefined : { skewX }} className={className}>{children}</motion.div>;
}
