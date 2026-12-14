import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Where to go instead: it must lead to content that exists. */
  action?: ReactNode;
  /** Inside a dense screen (a table, a dashboard block), the title stays body-sized. */
  compact?: boolean;
}

/** Nothing to show yet: a true sentence and a way out, without decoration. */
export function EmptyState({ title, description, action, compact = false }: EmptyStateProps) {
  return (
    <div role="status" className={`rounded-card border border-line-soft bg-card text-center ${compact ? 'px-5 py-8' : 'px-6 py-10'}`}>
      <p className={compact ? 'text-sm font-medium text-t2' : 'text-lg font-semibold tracking-tight text-t1'}>{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-t3">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  /** The sentence the backend produced; it already knows what it refused. */
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-card border border-line-soft bg-card px-6 py-10 text-center">
      <p className="font-medium text-t1">{title}</p>
      {message && <p className="mt-2 text-sm text-t3">{message}</p>}
      {onRetry && <Button type="button" variant="secondary" className="mt-6" onClick={onRetry}>Réessayer</Button>}
    </div>
  );
}
