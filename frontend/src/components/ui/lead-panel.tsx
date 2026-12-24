import type { ReactNode } from 'react';

import { DismissButton } from '@/components/ui/dismiss-button';
import { cn } from '@/lib/utils';

interface LeadPanelProps {
  /** The figure or drawing in the gold block: a day, a duration, a progress. */
  mark: ReactNode;
  /** Under the mark, in one or two words. */
  caption?: ReactNode;
  label: ReactNode;
  title: string;
  children?: ReactNode;
  action: ReactNode;
  /** A real picture only, on a wide screen: never a drawn stand-in. */
  cover?: ReactNode;
  /** When the panel only suggests something: closes it for a few days. */
  onHide?: () => void;
  className?: string;
}

/**
 * The one thing that matters on a screen, built like the logo: a solid gold block joined to a dark
 * panel. Once per screen, or it stops meaning anything.
 */
export function LeadPanel({ mark, caption, label, title, children, action, cover, onHide, className }: LeadPanelProps) {
  return (
    <div className={cn('grid grid-cols-[6.5rem_minmax(0,1fr)] overflow-hidden rounded-card bg-card sm:grid-cols-[11rem_minmax(0,1fr)]', cover && 'xl:grid-cols-[11rem_minmax(0,1fr)_20rem]', className)}>
      <div className="flex flex-col justify-end bg-gold-400 p-4 text-black sm:p-6">
        <span className="font-display text-4xl font-bold leading-none tracking-tight tabular-nums sm:text-6xl">{mark}</span>
        {caption && <span className="mt-2 text-xs font-semibold leading-snug sm:text-sm">{caption}</span>}
      </div>
      <div className="relative flex min-w-0 flex-col items-start gap-5 p-4 sm:p-7">
        {onHide && <DismissButton onClick={onHide} what={title} className="absolute right-1 top-1 sm:right-3 sm:top-3" />}
        <div className="min-w-0">
          <p className={cn('flex items-center gap-2 text-sm text-t3', onHide && 'pr-8')}>{label}</p>
          <h2 className="mt-1.5 text-xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{title}</h2>
          {children && <div className="mt-2.5 line-clamp-3 max-w-xl text-sm leading-relaxed text-t2 sm:text-base">{children}</div>}
        </div>
        <div className="mt-auto max-w-full">{action}</div>
      </div>
      {cover && <div aria-hidden="true" className="hidden items-center bg-noir-900 xl:flex">{cover}</div>}
    </div>
  );
}
