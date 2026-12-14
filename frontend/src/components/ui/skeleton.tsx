import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** A placeholder block; the caller gives it the shape of what is coming. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-card bg-card motion-reduce:animate-none', className)} />;
}

interface LoadingProps {
  /** Read by screen readers in place of the placeholders. */
  label: string;
  className?: string;
  children: ReactNode;
}

export function Loading({ label, className, children }: LoadingProps) {
  return (
    <div role="status" className={cn('animate-appear', className)}>
      {children}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** Placeholder lines while a list loads, at the height of the rows they stand for. */
export function RowsLoading({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <Loading label={label} className="border-t border-line-soft">
      {Array.from({ length: rows }, (_, index) => <Skeleton key={index} className="h-[73px] rounded-none border-b border-line-soft" />)}
    </Loading>
  );
}
