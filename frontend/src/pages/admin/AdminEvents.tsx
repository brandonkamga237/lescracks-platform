import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AdminConfirm, AdminPagination, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import EventForm from '@/components/admin/EventForm';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import { TYPE_LABEL } from '@/components/events/AgendaItem';
import { Ban, CheckCircle2, ExternalLink, Pencil, Plus, Send, Trash2, Users } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { eventPath } from '@/lib/slugs';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { EventStatus, EventSummary } from '@/services/types';

const FORMAT = { ONLINE: 'en ligne', OFFLINE: 'sur place', HYBRID: 'hybride' };
const dayTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// Enough for years of them: the filters then work on the whole list.
const SIZE = 100;

type Filter = 'all' | 'upcoming' | 'DRAFT' | 'past' | 'CANCELLED';
const over = (event: EventSummary) => event.status === 'COMPLETED' || new Date(event.endDate ?? event.startDate).getTime() < Date.now();
const IS: Record<Filter, (event: EventSummary) => boolean> = {
  all: () => true,
  upcoming: (event) => event.status === 'PUBLISHED' && !over(event),
  DRAFT: (event) => event.status === 'DRAFT',
  past: (event) => event.status !== 'DRAFT' && event.status !== 'CANCELLED' && over(event),
  CANCELLED: (event) => event.status === 'CANCELLED',
};
const FILTERS: Array<[Filter, string]> = [['all', 'Tous'], ['upcoming', 'À venir'], ['DRAFT', 'Brouillons'], ['past', 'Passés'], ['CANCELLED', 'Annulés']];

const NEXT: Record<'publish' | 'complete' | 'cancel', EventStatus> = { publish: 'PUBLISHED', complete: 'COMPLETED', cancel: 'CANCELLED' };
const DONE = { publish: 'est en ligne', complete: 'est marqué terminé', cancel: 'est annulé', delete: 'est supprimé' };

export default function AdminEvents() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<EventSummary | null>(null);
  const [pending, setPending] = useState<{ event: EventSummary; action: 'delete' | 'cancel' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const events = useApi((signal) => adminApi.events(page, SIZE, signal), [page]);
  const all = events.data?.content ?? [];
  const shown = all.filter((event) => IS[filter](event) && matches(search, event.title, event.location ?? ''));
  const creating = params.has('nouveau');
  const closeForm = () => { setEditing(null); if (creating) setParams({}, { replace: true }); };

  async function act(event: EventSummary, action: keyof typeof DONE) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    setNotice('');
    try {
      if (action === 'delete') await adminApi.deleteEvent(event.id);
      else await adminApi.updateEvent(event.id, {
        title: event.title, description: event.description, type: event.type, format: event.format,
        startDate: event.startDate, endDate: event.endDate, location: event.location, status: NEXT[action],
        // The server takes what is left out as « no projects »: the settings of a hackathon travel with it.
        acceptsSubmissions: event.acceptsSubmissions, maxTeamSize: event.maxTeamSize,
        submissionDeadline: event.submissionsCloseAt === event.endDate ? null : event.submissionsCloseAt,
      });
      setPending(null);
      setNotice(`« ${event.title} » ${DONE[action]}.`);
      events.reload();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  const ask = (event: EventSummary, action: 'delete' | 'cancel') => { setFailure(null); setPending({ event, action }); };

  return (
    <AdminSection title="Rendez-vous" action={<button type="button" onClick={() => setParams({ nouveau: '1' })} className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Nouveau rendez-vous</button>}>
      {all.length > 0 && (
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Titre ou lieu' }} filter={filter} onFilter={setFilter}
          filters={FILTERS.map(([key, label]) => ({ key, label, count: all.filter(IS[key]).length }))} />
      )}
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      {failure && !pending && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      <AdminState loading={events.loading && !events.data} error={events.error} empty={!shown.length} onRetry={events.reload}
        emptyMessage={all.length === 0 ? 'Aucun rendez-vous pour le moment.' : 'Aucun rendez-vous ne correspond.'}>
        <RecordTable label="Rendez-vous" nameHeader="Rendez-vous" rows={shown} rowKey={(event) => event.id} name={(event) => event.title}
          open={(event) => (event.status === 'DRAFT' ? () => setEditing(event) : `/admin/rendez-vous/${event.id}`)}
          detail={(event) => `${TYPE_LABEL[event.type]}, ${FORMAT[event.format]}`}
          state={(event) => <StatusBadge status={event.status === 'PUBLISHED' && over(event) ? 'COMPLETED' : event.status} scheduledAt={event.scheduledAt} />}
          brief={(event) => <><time dateTime={event.startDate}>{dayTime.format(new Date(event.startDate))}</time><span>{event.registrationCount} inscrit{event.registrationCount > 1 ? 's' : ''}</span></>}
          columns={[
            { header: 'Date', cell: (event) => <time dateTime={event.startDate}>{dayTime.format(new Date(event.startDate))}</time> },
            { header: 'Inscrits', numeric: true, cell: (event) => event.registrationCount },
            { header: 'Vues', from: 'xl', numeric: true, cell: (event) => event.viewCount },
          ]}
          menu={(event) => [
            ...(event.status !== 'DRAFT' ? [{ label: event.acceptsSubmissions ? 'Inscrits et projets' : 'Inscrits', icon: Users, onSelect: () => navigate(`/admin/rendez-vous/${event.id}`) }] : []),
            { label: 'Modifier', icon: Pencil, onSelect: () => setEditing(event) },
            ...(event.status === 'PUBLISHED' ? [
              { label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(eventPath(event), '_blank', 'noopener') },
              { label: 'Marquer terminé', icon: CheckCircle2, disabled: busy, onSelect: () => void act(event, 'complete') },
            ] : [{ label: event.scheduledAt ? 'Publier maintenant' : 'Publier', icon: Send, disabled: busy, onSelect: () => void act(event, 'publish') }]),
            ...(event.status !== 'CANCELLED' ? [{ label: 'Annuler le rendez-vous', icon: Ban, disabled: busy, onSelect: () => ask(event, 'cancel') }] : []),
            { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => ask(event, 'delete') },
          ]} />
      </AdminState>
      {events.data && events.data.totalPages > 1 && <AdminPagination page={page} totalPages={events.data.totalPages} totalElements={events.data.totalElements} busy={events.loading} onChange={setPage} />}

      {(editing || creating) && <EventForm key={editing?.id ?? 'new'} event={editing ?? undefined} onCancel={closeForm} onCreated={() => { closeForm(); setNotice('Le rendez-vous est enregistré.'); events.reload(); }} />}
      <AdminConfirm open={pending !== null} busy={busy} error={failure} title={pending?.action === 'cancel' ? 'Annuler ce rendez-vous ?' : 'Supprimer ce rendez-vous ?'} label={pending?.action === 'cancel' ? 'Annuler le rendez-vous' : undefined} cancelLabel={pending?.action === 'cancel' ? 'Le garder' : undefined} danger
        description={pending ? (pending.action === 'cancel' ? `« ${pending.event.title} » disparaît du site. Ses informations et ses inscrits sont gardés.` : `« ${pending.event.title} » sera supprimé. C’est définitif. S’il a déjà des inscrits, annule-le plutôt.`) : ''}
        onCancel={() => { setPending(null); setFailure(null); }} onConfirm={() => { if (pending) void act(pending.event, pending.action); }} />
    </AdminSection>
  );
}
