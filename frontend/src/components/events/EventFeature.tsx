import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { Button } from '@/components/ui/button';
import { PulseDot } from '@/components/ui/pulse-dot';
import { attendanceLabel, eventPlace, isLive } from '@/lib/events';
import { eventDay, eventHour, eventMonth } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { EventSummary } from '@/services/types';

/** The next rendez-vous, given the room of a headline above the rest of the agenda. */
export default function EventFeature({ event, registered = false }: { event: EventSummary; registered?: boolean }) {
  const live = isLive(event);
  const count = attendanceLabel(event.registrationCount);
  return (
    <Link to={eventPath(event)} className={cn('group relative isolate grid overflow-hidden rounded-card border border-line-soft bg-card transition-colors hover:border-gold-400/40', event.coverImage && 'md:grid-cols-[16rem_minmax(0,1fr)]')}>
      {/* No cover, no block: an empty tint would push the date and the action down. */}
      {event.coverImage && (
        <div className="relative aspect-[21/9] overflow-hidden md:aspect-auto">
          <img src={event.coverImage} alt="" className="h-full w-full object-contain" />
        </div>
      )}
      <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-end sm:p-6">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-gold-ink">{live && <PulseDot />}{live ? 'En direct' : 'Prochain rendez-vous'}</p>
          <p className="mt-2 text-xl font-semibold leading-tight tracking-tight transition-colors group-hover:text-gold-ink sm:text-2xl">{event.title}</p>
          <p className="mt-2 text-sm text-t3">{TYPE_LABEL[event.type]} · {eventPlace(event)}{count && ` · ${count}`}{registered && ' · Inscrit'}</p>
        </div>
        <div className="flex shrink-0 items-end gap-5">
          <time dateTime={event.startDate} className="leading-none">
            <span className="block text-4xl font-semibold tracking-tight text-gold-ink">{eventDay(event.startDate)}</span>
            <span className="mt-1.5 block text-xs text-t3">{eventMonth(event.startDate)} · {eventHour(event.startDate)}</span>
          </time>
          <Button asChild><span>{live ? 'Rejoindre' : registered ? 'Voir le rendez-vous' : 'Voir et s’inscrire'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span></Button>
        </div>
      </div>
    </Link>
  );
}
