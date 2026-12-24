import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { Button } from '@/components/ui/button';
import { LeadPanel } from '@/components/ui/lead-panel';
import { PulseDot } from '@/components/ui/pulse-dot';
import { attendanceLabel, eventPlace, isLive } from '@/lib/events';
import { eventDay, eventHour, eventMonth } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import type { EventSummary } from '@/services/types';

/** The next rendez-vous, its day in the gold block above the rest of the agenda. */
export default function EventFeature({ event, registered = false }: { event: EventSummary; registered?: boolean }) {
  const live = isLive(event);
  return (
    <LeadPanel
      mark={eventDay(event.startDate)}
      caption={<time dateTime={event.startDate}>{eventMonth(event.startDate)}, {eventHour(event.startDate)}</time>}
      label={<>{live && <PulseDot />}{live ? 'En direct' : registered ? 'Tu participes' : 'Prochain rendez-vous'}</>}
      title={event.title}
      cover={event.coverImage && <img src={event.coverImage} alt="" className="aspect-video w-full object-contain" />}
      action={<Button asChild><Link to={eventPath(event)}>{live ? 'Rejoindre' : registered ? 'Voir le rendez-vous' : 'Voir et s’inscrire'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>}
    >
      {[TYPE_LABEL[event.type], eventPlace(event), attendanceLabel(event.registrationCount)].filter(Boolean).join(', ')}
    </LeadPanel>
  );
}
