import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

interface DashSectionProps {
  id: string;
  title: string;
  /** The page that holds the whole list. */
  more?: { to: string; label: string };
  /** In the side column: a card of its own, so a short block still reads as one. */
  panel?: boolean;
  children: ReactNode;
}

/** One block of the dashboard: a small title, a link to the full list, then the content. */
export default function DashSection({ id, title, more, panel = false, children }: DashSectionProps) {
  return (
    <section aria-labelledby={id} className={cn('min-w-0', panel && 'rounded-card border border-line-soft bg-card p-4')}>
      <div className={cn('flex items-center justify-between gap-4', !panel && 'border-b border-line-soft pb-2')}>
        <h2 id={id} className={cn('min-w-0 truncate font-semibold tracking-tight', panel ? 'text-sm' : 'text-base sm:text-lg')}>{title}</h2>
        {more && <Link to={more.to} className="-my-2 inline-flex min-h-10 shrink-0 items-center text-[13px] text-t3 underline-offset-4 transition-colors hover:text-t1 hover:underline">{more.label}</Link>}
      </div>
      {children}
    </section>
  );
}
