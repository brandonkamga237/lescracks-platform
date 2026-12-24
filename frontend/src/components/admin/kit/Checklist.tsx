import { Link } from 'react-router-dom';

import { Check } from '@/components/icons';
import { cn } from '@/lib/utils';

export interface CheckItem {
  label: string;
  done: boolean;
  /** Where to do it. */
  to: string;
  /** What is there, or what is missing. */
  detail?: string;
}

/** What is ready and what still has to be written, each line leading to its place. */
export default function Checklist({ items }: { items: CheckItem[] }) {
  return (
    <ul className="divide-y divide-line-soft">
      {items.map((item) => (
        <li key={item.label}>
          <Link to={item.to} className="group flex min-h-12 items-center gap-3 py-2 text-sm">
            <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', item.done ? 'border-success bg-success/15 text-success-ink' : 'border-t4')}>
              {item.done && <Check className="h-3 w-3" aria-hidden />}
              <span className="sr-only">{item.done ? 'Fait : ' : 'À faire : '}</span>
            </span>
            <span className={cn('min-w-0 flex-1', item.done ? 'text-t2' : 'font-medium text-t1')}>{item.label}</span>
            {item.detail && <span className="text-right text-xs text-t3">{item.detail}</span>}
            <span className="w-16 shrink-0 text-right text-xs font-medium text-gold-ink group-hover:underline">{item.done ? 'Modifier' : 'Remplir'}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
