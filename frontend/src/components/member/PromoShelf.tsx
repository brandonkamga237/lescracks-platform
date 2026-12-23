import type { ReactNode } from 'react';

import DashSection from '@/components/member/DashSection';

interface PromoShelfProps {
  id: string;
  title: string;
  more: { to: string; label: string };
  /** One element per card. */
  children: ReactNode[];
  className?: string;
}

/**
 * A shelf of cards the member can browse by sight: on a phone a row to swipe, one card and a
 * half in view so the next one shows; from the small breakpoint a grid of two.
 */
export default function PromoShelf({ id, title, more, children, className }: PromoShelfProps) {
  if (children.length === 0) return null;
  return (
    <DashSection id={id} title={title} more={more} className={className}>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
        {children.map((child, index) => <li key={index} className="w-[78%] shrink-0 snap-start sm:w-auto">{child}</li>)}
      </ul>
    </DashSection>
  );
}
