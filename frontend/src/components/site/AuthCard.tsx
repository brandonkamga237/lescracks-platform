import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

import { SplitText } from '@/components/motion/SplitText';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface AuthCardProps {
  eyebrow: string;
  title: string;
  lead: string;
  children: ReactNode;
  /** From the large breakpoint up, the title sits beside the form instead of above it, so a long form needs no scrolling. */
  wide?: boolean;
}

/** The card every airlock screen opens with: who it is for, the title, then its form or its answer. */
export default function AuthCard({ eyebrow, title, lead, children, wide = false }: AuthCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
      aria-labelledby="auth-title"
      className={cn('w-full rounded-card border border-line bg-card/90 p-6 shadow-large backdrop-blur-xl sm:p-10', wide && 'lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10 lg:p-9')}
    >
      <div className={cn(wide && 'lg:flex lg:flex-col lg:justify-center lg:border-r lg:border-line-soft lg:pr-10')}>
        <p className="label !text-gold-400">{eyebrow}</p>
        <SplitText as="h1" id="auth-title" onMount delay={0.15} parts={[title]} className="mt-4 text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.04em]" />
        <p className="mt-3 text-[15px] leading-relaxed text-t3">{lead}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </motion.section>
  );
}
