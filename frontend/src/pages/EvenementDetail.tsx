import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Download, MapPin, Radio } from '@/components/icons';

import Prose from '@/components/common/Prose';
import SEO from '@/components/common/SEO';
import ShareButton from '@/components/common/ShareButton';
import StickyActionBar from '@/components/common/StickyActionBar';
import { TYPE_LABEL } from '@/components/events/AgendaItem';
import EventRegistrationAction from '@/components/events/EventRegistrationAction';
import HackathonSteps from '@/components/events/HackathonSteps';
import ProjectSubmission from '@/components/events/ProjectSubmission';
import ViewCount from '@/components/events/ViewCount';
import DetailLayout from '@/components/layout/DetailLayout';
import { BackLink } from '@/components/ui/back-link';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { FactList } from '@/components/ui/fact-list';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { PulseDot } from '@/components/ui/pulse-dot';
import { useApi } from '@/hooks/useApi';
import { useEventRegistration } from '@/hooks/useEventRegistration';
import { downloadIcs, googleCalendarUrl } from '@/lib/calendar';
import { deriveEventStatus } from '@/lib/eventStatus';
import { markdownToPlainText } from '@/lib/plainText';
import { eventPath } from '@/lib/slugs';
import { browserVisitorId } from '@/lib/visitor';
import { api } from '@/services/api';

const FORMAT_LABEL = { ONLINE: 'En ligne', OFFLINE: 'Sur place', HYBRID: 'Hybride' } as const;
const dayFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' });
const hourFormat = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short' });

/** When it takes place: the day, then its hours; an end on another day gets a line of its own. */
function when(startDate: string, endDate?: string | null) {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  const sameDay = end !== null && start.toDateString() === end.toDateString();
  return (
    <>
      <time dateTime={startDate} className="block text-t1 first-letter:uppercase">{dayFormat.format(start)}</time>
      <span className="block">{hourFormat.format(start)}{end && sameDay && ` – ${hourFormat.format(end)}`} <span className="text-t4">dans ton fuseau horaire</span></span>
      {end && !sameDay && <span className="block">Jusqu’au <time dateTime={endDate as string}>{dayFormat.format(end)}, {hourFormat.format(end)}</time></span>}
    </>
  );
}

/** A rendez-vous: what, when and where up front with the one action, the practical card beside the programme. */
export default function EvenementDetail() {
  const { id = '' } = useParams();
  const hasParam = id.trim().length > 0;
  const event = useApi((signal) => (hasParam ? api.event(id, signal) : Promise.resolve(null)), [id, hasParam], `event:${id}`);
  const loaded = hasParam && !event.loading && !event.error && event.data ? event.data : null;
  const [failedImage, setFailedImage] = useState<string | undefined>(undefined);
  const [views, setViews] = useState<{ id: number; count: number } | null>(null);
  // Once per event and page: the development double effect would otherwise post twice.
  const counted = useRef<number | null>(null);
  const inPage = useRef<HTMLDivElement>(null);
  const registration = useEventRegistration(loaded);

  useEffect(() => {
    if (!loaded || loaded.status !== 'PUBLISHED' || counted.current === loaded.id) return;
    counted.current = loaded.id;
    api.recordEventView(loaded.id, browserVisitorId())
      .then(({ viewCount }) => setViews({ id: loaded.id, count: viewCount }))
      .catch(() => undefined);
  }, [loaded]);

  // « En ligne · En ligne » says nothing twice over: a place equal to the format is left out.
  const place = loaded?.location && loaded.location.trim().toLowerCase() !== FORMAT_LABEL[loaded.format].toLowerCase() ? loaded.location : null;
  const viewCount = loaded ? (views?.id === loaded.id ? views.count : loaded.viewCount ?? 0) : 0;
  const missing = !hasParam || event.error?.status === 404;
  const tense = loaded ? deriveEventStatus(loaded.startDate, loaded.endDate) : 'upcoming';
  const cancelled = loaded?.status === 'CANCELLED';
  const over = !cancelled && (loaded?.status === 'COMPLETED' || tense === 'closed');
  const isOpen = Boolean(loaded) && !cancelled && !over;
  const state = cancelled ? 'Annulé' : over ? 'Terminé' : tense === 'open' ? 'En direct' : 'À venir';

  return (
    <article>
      <SEO title={loaded?.title ?? (missing ? 'Rendez-vous introuvable' : 'Rendez-vous')} description={loaded ? markdownToPlainText(loaded.description).slice(0, 300) : 'Découvre les rendez-vous LesCracks pour apprendre et pratiquer la tech ensemble.'} image={loaded?.coverImage || undefined} url={loaded ? eventPath(loaded) : '/rendez-vous'} />
      <Container className="pb-20 pt-4 lg:pt-8">
        <BackLink to="/rendez-vous">Tous les rendez-vous</BackLink>

        {hasParam && event.loading && (
          <Loading label="Chargement du rendez-vous…" className="max-w-3xl space-y-4 py-6">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-12" />
            <Skeleton className="h-40" />
          </Loading>
        )}
        {missing && <div className="py-12"><EmptyState title="Ce rendez-vous est introuvable." description="Il n’est peut-être plus publié. Retrouve les autres dans l’agenda." action={<Button asChild variant="secondary"><Link to="/rendez-vous">Retour à l’agenda</Link></Button>} /></div>}
        {!missing && event.error && <div className="py-12"><ErrorState title="Impossible de charger ce rendez-vous." message={event.error.message} onRetry={event.reload} /></div>}

        {loaded && (
          <DetailLayout asideLabel="Informations pratiques"
            header={(
              <>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="rounded-full bg-gold-400 px-2.5 py-0.5 text-xs font-semibold text-black">{TYPE_LABEL[loaded.type]}</span>
                  <span className="inline-flex items-center gap-2 text-t3">{tense === 'open' && isOpen && <PulseDot />}{state}</span>
                  <ViewCount count={viewCount} spelledOut className="text-t4" />
                </div>
                <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{loaded.title}</h1>
              </>
            )}
            aside={(
              <>
                {loaded.coverImage && failedImage !== loaded.coverImage && (
                  <img src={loaded.coverImage} alt="" onError={() => setFailedImage(loaded.coverImage)} className="aspect-video w-full rounded-t-card bg-noir-900 object-contain" />
                )}
                <div className="space-y-5 p-5">
                  <FactList facts={[
                    { Icon: CalendarDays, label: 'Date', value: when(loaded.startDate, loaded.endDate) },
                    { Icon: place ? MapPin : Radio, label: 'Lieu', value: [FORMAT_LABEL[loaded.format], place].filter(Boolean).join(' · ') },
                  ]} />
                  {isOpen && <div ref={inPage}><EventRegistrationAction event={loaded} state={registration} variant="hero" /></div>}
                  <div className="space-y-2 border-t border-line-soft pt-4">
                    <ShareButton title={loaded.title} path={eventPath(loaded)} label="Partager" />
                    {isOpen && (
                      <div className="grid grid-cols-2 [&>*]:px-1">
                        <Button asChild size="sm" variant="quiet"><a href={googleCalendarUrl(loaded, `${window.location.origin}${eventPath(loaded)}`)} target="_blank" rel="noopener noreferrer"><CalendarPlus className="h-4 w-4" aria-hidden="true" />Google Agenda</a></Button>
                        <Button type="button" size="sm" variant="quiet" title="Apple, Outlook" onClick={() => downloadIcs(loaded, `${window.location.origin}${eventPath(loaded)}`)}><Download className="h-4 w-4" aria-hidden="true" />Fichier .ics</Button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}>
            {cancelled && <p role="status" className="mb-6 rounded-card border border-line-soft bg-card px-4 py-3 text-sm text-t2">Ce rendez-vous a été annulé. Les informations restent là pour référence.</p>}
            {over && <p className="mb-6 text-sm text-t3">Ce rendez-vous est terminé. <Link to="/rendez-vous" className="text-gold-ink underline-offset-4 hover:underline">Voir les prochains</Link></p>}
            {loaded.acceptsSubmissions && <HackathonSteps event={loaded} />}
            <section aria-labelledby="programme-title">
              <h2 id="programme-title" className="text-lg font-semibold tracking-tight">Au programme</h2>
              <div className="mt-3 min-w-0 break-words"><Prose text={loaded.description} /></div>
              {loaded.acceptsSubmissions && <ProjectSubmission event={loaded} />}
            </section>
          </DetailLayout>
        )}

        {/* Once registered there is nothing left to press, unless a project is expected. */}
        {loaded && isOpen && !registration.isAdmin && (!registration.registered || loaded.acceptsSubmissions) && (
          <StickyActionBar anchor={inPage} phoneOnly label="Participer au rendez-vous">
            <EventRegistrationAction event={loaded} state={registration} variant="bar" />
          </StickyActionBar>
        )}
      </Container>
    </article>
  );
}
