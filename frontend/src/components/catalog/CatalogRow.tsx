import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { cn } from '@/lib/utils';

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
  /** In a dashboard block: a smaller picture, and a phone drops the summary. */
  dense?: boolean;
}

/**
 * A course or an exam as one line of a list, built like an article of the blog: the text to read
 * on the left, the picture on the right. It holds as well with one entry as with thirty.
 */
export default function CatalogRow({ to, title, summary, label, cover, facts, progress, dense = false }: CatalogRowProps) {
  return (
    <Link to={to} className={cn('group grid grid-cols-[minmax(0,1fr)_7rem] gap-x-4 gap-y-2 border-b border-line-soft sm:grid-rows-[auto_1fr] sm:gap-x-8', dense ? 'py-4 sm:grid-cols-[minmax(0,1fr)_10rem]' : 'py-5 sm:grid-cols-[minmax(0,1fr)_14rem]')}>
      <span className="min-w-0">
        {label && <span className="mb-1 block text-[13px] text-t4">{label}</span>}
        <span className={cn('line-clamp-3 block font-semibold leading-snug tracking-tight text-t1 transition-colors [overflow-wrap:anywhere] group-hover:text-gold-ink', dense ? 'text-base' : 'text-[17px] sm:text-xl')}>{title}</span>
      </span>
      <span className="aspect-video self-start overflow-hidden rounded-control border border-line-soft bg-noir-900 sm:row-span-2">{cover}</span>
      <span className="col-span-2 min-w-0 sm:col-span-1">
        <span className={cn('line-clamp-2 max-w-2xl text-sm leading-relaxed text-t3', dense && 'hidden sm:line-clamp-2')}>{summary}</span>
        {progress && <span className="mt-3 block max-w-sm">{progress}</span>}
        <span className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-t4', dense ? 'sm:mt-2' : 'mt-3')}>{facts}</span>
      </span>
    </Link>
  );
}
