import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { IconType } from '@/components/icons';

import { DismissButton } from '@/components/ui/dismiss-button';
import { useSnooze } from '@/hooks/useSnooze';

interface PanelLinkProps {
  to: string;
  Icon: IconType;
  title: string;
  /** What this reminder is called once closed, and for how many days it then stays away. */
  snooze: { name: string; days?: number };
  children?: ReactNode;
}

/** A reminder in the side column: one thing to open, one line about it, and a cross to put it off. */
export default function PanelLink({ to, Icon, title, snooze, children }: PanelLinkProps) {
  const [hidden, hide] = useSnooze(snooze.name, snooze.days);
  if (hidden) return null;
  return (
    <div className="relative min-w-0">
      <Link to={to} className="flex h-full items-center gap-3 rounded-card bg-card p-5 pr-12 transition-colors hover:bg-tint/[0.08]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          {children && <span className="mt-0.5 block text-xs leading-relaxed text-t3">{children}</span>}
        </span>
      </Link>
      <DismissButton onClick={hide} what={title} className="absolute right-1 top-1" />
    </div>
  );
}
