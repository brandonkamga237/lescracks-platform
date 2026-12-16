import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { ListRow } from '@/components/ui/list-row';
import { attendanceLabel, eventPlace } from '@/lib/events';
import { eventDay, eventHour, eventMonth } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { EventSummary } from '@/services/types';

interface EventRowProps {
  event: EventSummary;
  dense?: boolean;
  /** Already over: the date stops calling for attention. */
  past?: boolean;
  /** The reader is signed up for it. */
  registered?: boolean;
}

/** An event as one line of an agenda: the day in large gold figures, then what and where. */
export default function EventRow({ event, dense = false, past = false, registered = false }: EventRowProps) {
  const own = registered ? (past ? 'Tu étais inscrit' : 'Tu participes') : null;
  const what = [own, TYPE_LABEL[event.type], eventPlace(event)].filter(Boolean).join(' · ');
  const count = attendanceLabel(event.registrationCount);
  return (
    <ListRow
      to={eventPath(event)}
      dense={dense}
      columns={dense ? 'grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:grid-cols-[4rem_minmax(0,1fr)_auto]' : 'grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:grid-cols-[7rem_minmax(0,1fr)_14rem_auto]'}
      leading={(
        <time dateTime={event.startDate} className="pl-2 leading-none">
          <span className={cn('block font-semibold tracking-tight', past ? 'text-t3' : 'text-gold-ink', dense ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl')}>{eventDay(event.startDate)}</span>
          <span className="mt-1.5 block whitespace-nowrap text-xs text-t3">{eventMonth(event.startDate)}</span>
          <span className="mt-1 block whitespace-nowrap text-xs text-t4">{eventHour(event.startDate)}</span>
        </time>
      )}
      title={event.title}
      subtitle={dense && count ? `${what} · ${count}` : what}
      meta={<>{what}{count && <><br />{count}</>}</>}
    />
  );
}
