import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, type IconType } from '@/components/icons';

interface PanelLinkProps {
  to: string;
  Icon: IconType;
  title: string;
  children?: ReactNode;
}

/** A side card of the dashboard that is one thing to open: what it is, one line about it. */
export default function PanelLink({ to, Icon, title, children }: PanelLinkProps) {
  return (
    <Link to={to} className="group flex min-w-0 items-center gap-3 rounded-card border border-line-soft bg-card p-4 transition-colors hover:border-gold-400/40">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium transition-colors group-hover:text-gold-ink">{title}</span>
        {children && <span className="mt-0.5 block text-xs leading-relaxed text-t3">{children}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-t4" aria-hidden="true" />
    </Link>
  );
}
