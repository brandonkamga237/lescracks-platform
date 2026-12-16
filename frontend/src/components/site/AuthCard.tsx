import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface AuthCardProps {
  title: string;
  lead: string;
  children: ReactNode;
  /** From the large breakpoint up, the title sits beside the form instead of above it, so a long form needs no scrolling. */
  wide?: boolean;
}

/** What every airlock screen opens with: a short title, then its form or its answer. A phone needs no frame around it. */
export default function AuthCard({ title, lead, children, wide = false }: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className={cn('w-full sm:rounded-card sm:border sm:border-line sm:bg-card sm:p-8', wide && 'lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10')}
    >
      <div className={cn(wide && 'lg:flex lg:flex-col lg:justify-center lg:border-r lg:border-line-soft lg:pr-10')}>
        <h1 id="auth-title" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-t3">{lead}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
