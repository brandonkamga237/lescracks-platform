import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mic, Rocket, Trophy, Users, Video, Wrench } from '@/components/icons';

import ShareButton from '@/components/common/ShareButton';

import ViewCount from '@/components/events/ViewCount';
import { eventPath } from '@/lib/slugs';
import type { EventSummary, EventType } from '@/services/types';

// The one list of type names: the agenda filter, the back-office form and every page read it.
export const TYPE_LABEL: Record<EventType, string> = { BOOTCAMP: 'Bootcamp', WORKSHOP: 'Atelier', WEBINAR: 'Webinaire', CONFERENCE: 'Conférence', HACKATHON: 'Hackathon' };
export const FORMAT_LABEL = { ONLINE: 'En ligne', OFFLINE: 'Sur place', HYBRID: 'Hybride' } as const;
export const TYPE_ICON = { BOOTCAMP: Rocket, WORKSHOP: Wrench, WEBINAR: Video, CONFERENCE: Mic, HACKATHON: Trophy } as const;

const monthFormat = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });

interface AgendaItemProps {
  event: EventSummary;
  cataloguePath: string;
}

/**
 * One line of the agenda: an oversized date column, then the title and its
 * practical details. Reads like the calendar page of a magazine.
 */
function AgendaItem({ event, cataloguePath }: AgendaItemProps) {
  const start = new Date(event.startDate);
  const hasDate = !Number.isNaN(start.getTime());
  const meta = [TYPE_LABEL[event.type], FORMAT_LABEL[event.format], event.location]
    .filter(Boolean)
    .join('  ·  ');
  const TypeIcon = TYPE_ICON[event.type];

  return (
    <li className="flex items-start gap-2 border-t border-line pr-2">
      <Link
        to={eventPath(event)}
        state={{ cataloguePath }}
        className="group grid min-w-0 flex-1 grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-x-4 px-2 py-6 transition-colors hover:bg-noir-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-8"
      >
        <span aria-hidden className="pt-0.5">
          {hasDate ? (
            <>
              <span className="block font-display text-3xl font-bold leading-[0.9] text-t1 sm:text-4xl">
                {start.getDate()}
              </span>
              <span className="kicker mt-2 block">
                {weekdayFormat.format(start)} {monthFormat.format(start)}
              </span>
            </>
          ) : (
            <span className="block font-display text-3xl leading-none text-t4">·</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block break-words font-display text-xl font-bold leading-tight text-t1 transition-colors group-hover:text-gold-ink sm:text-2xl">
            {event.title}
          </span>
          <span className="label mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <TypeIcon className="h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden />
            {meta}
            <ViewCount count={event.viewCount ?? 0} className="ml-2" />
            {event.registrationCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1.5 font-semibold text-gold-ink">
                <Users className="h-3.5 w-3.5" aria-hidden />{event.registrationCount.toLocaleString('fr-FR')} {event.registrationCount > 1 ? 'inscrits' : 'inscrit'}
              </span>
            )}
          </span>
        </span>
        <ArrowUpRight className="mt-1 h-5 w-5 text-t4 opacity-0 transition-opacity group-hover:text-gold-ink group-hover:opacity-100" aria-hidden />
      </Link>
      <ShareButton title={event.title} path={eventPath(event)} label={`Partager « ${event.title} »`} iconOnly className="mt-5 shrink-0" />
    </li>
  );
}

export default memo(AgendaItem);
