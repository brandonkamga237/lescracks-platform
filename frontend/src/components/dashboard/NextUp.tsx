import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, X } from '@/components/icons';

import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { Button } from '@/components/ui/button';
import { PulseDot } from '@/components/ui/pulse-dot';
import { useDismissed } from '@/hooks/useDismissed';
import { eventPlace } from '@/lib/events';
import { eventTeaser } from '@/lib/eventMoment';
import { eventPath } from '@/lib/slugs';
import type { EventSummary, MyEvent } from '@/services/types';

interface NextUpProps {
  /** Whose dashboard it is: closing the banner is remembered per member on this browser. */
  memberId: number | string;
  /** The member's own next rendez-vous, or the one happening now. */
  mine?: MyEvent;
  live: boolean;
  /** How many more they are signed up for after it. */
  others: number;
  /** The platform's next rendez-vous, offered when they have none of their own. */
  suggestion?: EventSummary;
}

/**
 * The one thing to do next, at the top of the dashboard: join, prepare, or sign up.
 *
 * It shows only when there is something to point at: the member's own next rendez-vous (or the one
 * happening now), else the platform's next one they have not signed up for. The reader can close it.
 * What is closed is that event in that state, so it returns when the rendez-vous goes live and when
 * a different one becomes the next.
 */
export default function NextUp({ memberId, mine, live, others, suggestion }: NextUpProps) {
  const target = mine ?? suggestion;
  const state = mine ? (live ? 'live' : 'mine') : 'suggestion';
  const [dismissed, dismiss] = useDismissed(`next-up:${memberId}:${state}:${target?.id ?? 'none'}`);
  if (!target || dismissed) return null;

  const event = target;
  const label = mine ? (live ? 'C’est maintenant' : 'Ton prochain rendez-vous') : 'Prochain rendez-vous sur LesCracks';
  const action = mine ? (live ? 'Rejoindre' : 'Voir le rendez-vous') : 'Je m’inscris';

  return (
    <section aria-labelledby="next-up-title" className="relative flex flex-col gap-5 rounded-3xl border border-gold-400/25 bg-gold-400/[0.05] p-5 pr-12 sm:flex-row sm:items-center sm:justify-between sm:p-6 sm:pr-14">
      <div className="flex min-w-0 items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold-400/15 text-gold-400"><CalendarDays className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-gold-400">{live && <PulseDot />}{label}</p>
          <h2 id="next-up-title" className="mt-1 text-lg font-semibold leading-snug tracking-tight sm:text-xl">{event.title}</h2>
          <p className="mt-1 text-sm text-white/55">
            {TYPE_LABEL[event.type]} · {live ? 'En direct' : eventTeaser(event.startDate)}
            {'format' in event && ` · ${eventPlace(event)}`}
            {mine && others > 0 && ` · et ${others} autre${others > 1 ? 's' : ''} ensuite`}
          </p>
        </div>
      </div>
      <Button asChild className="shrink-0 font-semibold">
        <Link to={eventPath(event)}>{action}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></Link>
      </Button>
      <button type="button" onClick={dismiss} aria-label="Masquer ce rappel" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-xl text-t3 transition-colors hover:bg-white/5 hover:text-t1 sm:right-3 sm:top-3">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}
