import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from '@/components/icons';

interface ListRowProps {
  to: string;
  title: ReactNode;
  /** Before the title: a date, a drawing. */
  leading?: ReactNode;
  subtitle?: ReactNode;
}

/** One line that opens a page. Space separates it from the next; its ground answers the pointer. */
export function ListRow({ to, title, leading, subtitle }: ListRowProps) {
  return (
    <Link to={to} className="group -mx-2 flex items-center gap-4 rounded-card p-2 transition-colors duration-150 hover:bg-tint/[0.05]">
      {leading}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 font-medium leading-snug tracking-tight [overflow-wrap:anywhere]">{title}</span>
        {subtitle && <span className="mt-1 block text-sm text-t3">{subtitle}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-t4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
