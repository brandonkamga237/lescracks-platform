import { ChevronLeft, ChevronRight } from '@/components/icons';
import { cn } from '@/lib/utils';

interface PageTurnerProps {
  page: number;
  pages: number;
  onTurn: (page: number) => void;
  /** What is turned, for screen readers. */
  what: string;
  className?: string;
}

const ARROW = 'grid h-11 w-11 place-items-center rounded-full bg-yule-snow/10 text-yule-snow transition-colors hover:bg-yule-snow/20 disabled:opacity-30 disabled:hover:bg-yule-snow/10';

/** Back, where one is, forward. Nothing at all when there is a single page. */
export default function PageTurner({ page, pages, onTurn, what, className }: PageTurnerProps) {
  if (pages < 2) return null;
  return (
    <nav aria-label={what} className={cn('flex items-center gap-2', className)}>
      <button type="button" aria-label="Page précédente" disabled={page === 0} onClick={() => onTurn(page - 1)} className={ARROW}><ChevronLeft className="h-5 w-5" aria-hidden /></button>
      <span aria-live="polite" className="min-w-10 text-center text-sm tabular-nums text-yule-frost"><span className="sr-only">Page </span>{page + 1} / {pages}</span>
      <button type="button" aria-label="Page suivante" disabled={page >= pages - 1} onClick={() => onTurn(page + 1)} className={ARROW}><ChevronRight className="h-5 w-5" aria-hidden /></button>
    </nav>
  );
}
