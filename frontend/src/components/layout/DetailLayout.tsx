import type { ReactNode } from 'react';

interface DetailLayoutProps {
  /** What the page is about: its kind, its title, its summary. */
  header: ReactNode;
  /** The card that holds the action and the practical facts. */
  aside: ReactNode;
  asideLabel: string;
  children: ReactNode;
}

/**
 * The one shape of a course, an exam and a rendez-vous: read on the left, act on the right. The
 * action card stays in view on a wide screen and comes right after the title on a phone.
 */
export default function DetailLayout({ header, aside, asideLabel, children }: DetailLayoutProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-8">
      <header className="min-w-0">{header}</header>
      <aside aria-label={asideLabel} className="min-w-0 self-start rounded-card border border-line-soft bg-card lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">{aside}</aside>
      <div className="min-w-0 max-w-[46rem]">{children}</div>
    </div>
  );
}
