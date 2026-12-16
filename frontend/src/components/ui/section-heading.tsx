import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@/components/icons';

interface SectionHeadingProps {
  id: string;
  title: string;
  /** A link to the full list, at the end of the line. */
  action?: { to: string; label: string };
}

/** A section's opening: its title, and an optional link to see more. */
export function SectionHeading({ id, title, action }: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 id={id} className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      {action && (
        <Link to={action.to} className="group inline-flex min-h-11 items-center gap-1.5 text-sm text-t2 transition-colors hover:text-t1">
          {action.label}
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
