import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { MoreHorizontal } from '@/components/icons';
import type { IconType } from '@/components/icons';
import { cn } from '@/lib/utils';

export interface MenuItem {
  label: string;
  icon: IconType;
  onSelect: () => void;
  /** Loses something: set apart at the bottom, in red. */
  danger?: boolean;
  disabled?: boolean;
}

interface RowMenuProps {
  /** What the actions apply to, read aloud with the button. */
  label: string;
  items: MenuItem[];
  className?: string;
}

const WIDTH = 232;

/** Everything that can be done to one item, behind one button at the same place on every row. */
export default function RowMenu({ label, items, className }: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const ordered = [...items.filter((item) => !item.danger), ...items.filter((item) => item.danger)];

  useLayoutEffect(() => {
    if (!open || !trigger.current || !menu.current) return;
    const anchor = trigger.current.getBoundingClientRect();
    const height = menu.current.offsetHeight;
    const below = anchor.bottom + 6;
    setPlace({
      top: below + height > window.innerHeight - 8 ? Math.max(8, anchor.top - height - 6) : below,
      left: Math.max(8, Math.min(anchor.right - WIDTH, window.innerWidth - WIDTH - 8)),
    });
    menu.current.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    };
    const leave = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', leave, true);
    window.addEventListener('resize', leave);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', leave, true);
      window.removeEventListener('resize', leave);
    };
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const buttons = [...(menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    const from = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(from + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
  }

  return (
    <>
      <button ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Actions : ${label}`} title="Actions"
        onClick={() => { setPlace(null); setOpen(!open); }}
        className={cn('relative z-10 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-700 hover:text-t1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400', open && 'bg-noir-700 text-t1', className)}>
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </button>
      {open && createPortal(
        // Measured before it is shown, so that it never opens outside the window.
        <div ref={menu} role="menu" aria-label={label} onKeyDown={onKeyDown} style={{ width: WIDTH, top: place?.top ?? 0, left: place?.left ?? 0, visibility: place ? 'visible' : 'hidden' }}
          className="fixed z-[70] rounded-lg border border-line bg-noir-900 p-1 text-t1 shadow-2xl">
          {ordered.map((item, index) => (
            <button key={item.label} type="button" role="menuitem" disabled={item.disabled}
              onClick={() => { setOpen(false); trigger.current?.focus(); item.onSelect(); }}
              className={cn('flex min-h-10 w-full items-center gap-3 rounded px-3 text-left text-sm transition-colors focus:outline-none disabled:opacity-40',
                item.danger ? 'text-error-ink hover:bg-error/10 focus:bg-error/10' : 'text-t2 hover:bg-noir-700 hover:text-t1 focus:bg-noir-700 focus:text-t1',
                item.danger && index > 0 && !ordered[index - 1].danger && 'mt-1')}>
              <item.icon className="h-4 w-4 shrink-0" aria-hidden />{item.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
