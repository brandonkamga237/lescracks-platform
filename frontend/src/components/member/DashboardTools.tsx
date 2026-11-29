import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Search } from '@/components/icons';

import { cn } from '@/lib/utils';

const TOOL = 'grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-card text-t2 transition-colors hover:border-line-strong hover:text-t1';

/** Search and notifications at the top of the dashboard. Search opens the blog's own search; no notification feed exists yet, so the panel says so. */
export default function DashboardTools() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative flex items-center gap-2.5">
      <Link to="/blog" className="hidden h-11 w-[21rem] items-center gap-2.5 rounded-xl border border-line bg-card px-3.5 text-sm text-t4 transition-colors hover:border-line-strong md:flex">
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="flex-1">Rechercher un article…</span>
      </Link>
      <Link to="/blog" aria-label="Rechercher" className={cn(TOOL, 'md:hidden')}><Search className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
      <button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)} className={cn(TOOL, open && 'border-gold-400 text-t1')}>
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {open && (
        <div role="region" aria-label="Notifications" className="absolute right-0 top-14 z-30 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-popover p-4 shadow-large">
          <p className="font-display text-base font-semibold">Notifications</p>
          <p className="mt-3 rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-t3">Rien de nouveau pour le moment.</p>
        </div>
      )}
    </div>
  );
}
