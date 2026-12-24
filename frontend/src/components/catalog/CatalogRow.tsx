import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface CatalogRowProps {
  to: string;
  title: string;
  summary: string;
  /** Above the title: the theme, or the kind of content in a mixed list. */
  label?: string | null;
  cover: ReactNode;
  /** Under the summary: how long, how many, how far. */
  facts: ReactNode;
  progress?: ReactNode;
}

/**
 * A course or an exam as one block to press: its picture whole and large, then what it is. It
 * holds as well with one entry as with thirty.
 */
export default function CatalogRow({ to, title, summary, label, cover, facts, progress }: CatalogRowProps) {
  return (
    <Link to={to} className="group grid overflow-hidden rounded-card bg-card transition-colors duration-200 hover:bg-tint/[0.08] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <span className="block aspect-video self-center overflow-hidden bg-noir-900">{cover}</span>
      <span className="flex min-w-0 flex-col justify-center p-5 sm:p-7">
        {label && <span className="mb-1.5 block text-[13px] text-t3">{label}</span>}
        <span className="block text-xl font-semibold leading-snug tracking-tight text-t1 transition-colors [overflow-wrap:anywhere] group-hover:text-gold-ink sm:text-2xl">{title}</span>
        <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-t3 sm:text-[15px]">{summary}</span>
        {progress && <span className="mt-4 block max-w-sm">{progress}</span>}
        <span className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-t2 empty:hidden">{facts}</span>
      </span>
    </Link>
  );
}
