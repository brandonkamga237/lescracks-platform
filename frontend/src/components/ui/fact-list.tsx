import type { ReactNode } from 'react';
import type { IconType } from '@/components/icons';

export interface Fact {
  Icon: IconType;
  /** Said to screen readers when the value speaks for itself on screen. */
  label: string;
  value: ReactNode;
}

/** The practical facts of a page, one per line: an icon, then the value. */
export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="space-y-2.5 text-sm">
      {facts.map(({ Icon, label, value }) => (
        <div key={label} className="flex gap-3">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
          <dt className="sr-only">{label}</dt>
          <dd className="min-w-0 text-t2 [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
