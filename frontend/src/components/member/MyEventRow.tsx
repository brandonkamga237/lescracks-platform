import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { DateTile } from '@/components/ui/date-tile';
import { ListRow } from '@/components/ui/list-row';
import { PulseDot } from '@/components/ui/pulse-dot';
import { eventHour } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { MyEvent, RegistrationStatus } from '@/services/types';

export type Tense = 'live' | 'coming' | 'past';

const PAST_STATUS: Partial<Record<RegistrationStatus, string>> = { ATTENDED: 'Présent', ABSENT: 'Absent' };

function stateOf(event: MyEvent, tense: Tense): string {
  if (tense === 'live') return 'En direct';
  if (tense === 'coming') return 'Inscrit';
  return PAST_STATUS[event.status] ?? 'Terminé';
}

/** One of the member's own rendez-vous as an agenda line: the day, what it is, and where they stand. */
export default function MyEventRow({ event, tense }: { event: MyEvent; tense: Tense }) {
  const state = stateOf(event, tense);
  const facts = [state, TYPE_LABEL[event.type], eventHour(event.startDate)].join(', ');
  return (
    <ListRow
      to={eventPath(event)}
      leading={<DateTile date={event.startDate} past={tense === 'past'} />}
      title={event.title}
      subtitle={<span className={cn('inline-flex items-center gap-2', tense === 'live' && 'text-gold-ink')}>{tense === 'live' && <PulseDot />}{facts}</span>}
    />
  );
}
