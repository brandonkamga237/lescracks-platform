import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

/** A thin amber line along the top of the window that fills as the page is read. */
export function ScrollProgress() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const eased = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden="true" style={{ scaleX: reduced ? scrollYProgress : eased }} className="fixed inset-x-0 top-0 z-[70] h-0.5 origin-left bg-gold-400" />;
}
