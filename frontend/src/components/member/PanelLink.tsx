import { Link } from 'react-router-dom';

import { DismissButton } from '@/components/ui/dismiss-button';
import type { Reminder } from '@/hooks/useReminder';

/** A reminder in the side column: one thing to open, one line about it, and a cross to put it off. */
export default function PanelLink({ to, Icon, title, text, hide }: Reminder) {
  return (
    <div className="relative min-w-0">
      <Link to={to} className="flex h-full items-center gap-3 rounded-card bg-card p-4 pr-12 transition-colors hover:bg-tint/[0.08]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-t3">{text}</span>
        </span>
      </Link>
      <DismissButton onClick={hide} what={title} className="absolute right-1 top-1" />
    </div>
  );
}
