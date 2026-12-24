import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { DismissButton } from '@/components/ui/dismiss-button';
import { cn } from '@/lib/utils';

interface DashSectionProps {
  id: string;
  title: string;
  /** The page that holds the whole list. */
  more?: { to: string; label: string };
  /** In the side column: a card of its own, so a short block still reads as one. */
  panel?: boolean;
  /** For a block that only suggests something: closes it for a few days. */
  onHide?: () => void;
  children: ReactNode;
}

/** One block of the dashboard: a small title, a link to the full list, then the content. */
export default function DashSection({ id, title, more, panel = false, onHide, children }: DashSectionProps) {
  return (
    <section aria-labelledby={id} className={cn('min-w-0', panel && 'rounded-card bg-card p-5')}>
      <div className={cn('flex items-center justify-between gap-4', panel ? 'mb-2' : 'mb-4')}>
        <h2 id={id} className={cn('min-w-0 truncate font-semibold tracking-tight', panel ? 'text-base' : 'text-xl')}>{title}</h2>
        <div className="-my-2 flex shrink-0 items-center gap-1">
          {more && <Link to={more.to} className="inline-flex min-h-10 items-center text-[13px] text-t3 underline-offset-4 transition-colors hover:text-t1 hover:underline">{more.label}</Link>}
          {onHide && <DismissButton onClick={onHide} what={title} className="-mr-3" />}
        </div>
      </div>
      {children}
    </section>
  );
}
