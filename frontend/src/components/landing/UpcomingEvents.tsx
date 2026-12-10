import EventRow from '@/components/events/EventRow';
import { Drift } from '@/components/motion/Drift';
import { Band } from '@/components/ui/band';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import type { EventSummary } from '@/services/types';

/** The next rendez-vous, laid over the ivory band; each row slides in with the scroll. */
export default function UpcomingEvents({ events }: { events: EventSummary[] }) {
  return (
    <Band id="rendez-vous" overlap labelledBy="events-title">
      <Container className="pb-20 pt-20 sm:pt-28">
        <SectionHeading id="events-title" eyebrow="Agenda" title={['Prochains rendez-vous.', { text: 'Ateliers, webinaires et conférences.', className: 'text-white/40' }]} action={{ to: '/rendez-vous', label: 'Tout l’agenda' }} />
        <ul className="mt-14 overflow-hidden border-t border-white/10">
          {events.map((event) => (
            <li key={event.id}>
              <Drift x={[96, 0]} opacity={[0, 1]} offset={['start end', 'start 0.8']}><EventRow event={event} /></Drift>
            </li>
          ))}
        </ul>
      </Container>
    </Band>
  );
}
