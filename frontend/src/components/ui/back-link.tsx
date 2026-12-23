import { Link } from 'react-router-dom';
import { ArrowLeft } from '@/components/icons';

import { cn } from '@/lib/utils';

interface BackLinkProps {
  to: string;
  children: string;
  className?: string;
}

/** The way back to the list, on a wide screen only: a phone already has it in the top bar. */
export function BackLink({ to, children, className }: BackLinkProps) {
  return (
    <Link to={to} className={cn('group mb-4 hidden min-h-9 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1 lg:inline-flex', className)}>
      <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />{children}
    </Link>
  );
}
