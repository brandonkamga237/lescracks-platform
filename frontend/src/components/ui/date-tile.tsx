import { eventDay, eventMonth } from '@/lib/eventMoment';
import { cn } from '@/lib/utils';

/** A day as the leaf of a calendar: the figure, then the month. */
export function DateTile({ date, past = false }: { date: string; past?: boolean }) {
  return (
    <time dateTime={date} className="grid h-14 w-14 shrink-0 place-content-center rounded-control bg-tint/[0.06] text-center">
      <span className={cn('block font-display text-xl font-bold leading-none tabular-nums', past ? 'text-t3' : 'text-gold-ink')}>{eventDay(date)}</span>
      <span className="mt-1 block text-xs leading-none text-t3">{eventMonth(date)}</span>
    </time>
  );
}
