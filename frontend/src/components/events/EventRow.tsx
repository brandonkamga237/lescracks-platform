import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { DateTile } from '@/components/ui/date-tile';
import { ListRow } from '@/components/ui/list-row';
import { attendanceLabel, eventPlace } from '@/lib/events';
import { eventHour } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import type { EventSummary } from '@/services/types';

interface EventRowProps {
  event: EventSummary;
  /** Already over: the date stops calling for attention. */
  past?: boolean;
  /** The reader is signed up for it. */
  registered?: boolean;
}

/** A rendez-vous as one line of an agenda: its day, what it is and where. */
export default function EventRow({ event, past = false, registered = false }: EventRowProps) {
  const own = registered ? (past ? 'Tu étais inscrit' : 'Tu participes') : null;
  const facts = [own, TYPE_LABEL[event.type], eventPlace(event), eventHour(event.startDate), attendanceLabel(event.registrationCount)];
  return <ListRow to={eventPath(event)} leading={<DateTile date={event.startDate} past={past} />} title={event.title} subtitle={facts.filter(Boolean).join(', ')} />;
}
