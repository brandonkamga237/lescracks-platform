import { useRef, type ReactNode } from 'react';
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from 'framer-motion';

interface ScaleInSectionProps {
  children: ReactNode;
  className?: string;
  id?: string;
  labelledBy?: string;
}

/**
 * A section that opens out of a narrow mask and grows to full size as it arrives, so it reads as laid
 * over the one before; as it leaves it sinks back and darkens under the next one, like a stacked card.
 */
export function ScaleInSection({ children, className, id, labelledBy }: ScaleInSectionProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress: arrival } = useScroll({ target: ref, offset: ['start end', 'start 0.4'] });
  const { scrollYProgress: departure } = useScroll({ target: ref, offset: ['end end', 'end start'] });
  const scale = useTransform([arrival, departure], ([a, d]: number[]) => (0.88 + 0.12 * a) * (1 - 0.06 * d));
  const side = useTransform(arrival, [0, 1], [7, 0]);
  const radius = useTransform(arrival, [0, 1], [72, 0]);
  const clipPath = useMotionTemplate`inset(0% ${side}% 0% ${side}% round ${radius}px)`;
  const shade = useTransform(departure, [0, 1], [0, 0.4]);

  return (
    <motion.section ref={ref} id={id} aria-labelledby={labelledBy} style={reduced ? undefined : { scale, clipPath }} className={className}>
      {children}
      {!reduced && <motion.div aria-hidden="true" style={{ opacity: shade }} className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] bg-black" />}
    </motion.section>
  );
}
