import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { AdminRow, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import EventCertificates from '@/components/admin/EventCertificates';
import Workspace from '@/components/admin/kit/Workspace';
import WriteToRegistrants from '@/components/admin/WriteToRegistrants';
import { Download, ExternalLink, Loader2 } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { eventPath } from '@/lib/slugs';
import { adminApi } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { AdminProject, AdminRegistration, ProjectStatus, RegistrationStatus } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

const ATTENDANCE_LABEL: Record<RegistrationStatus, string> = {
  REGISTERED: 'Inscrit', CANCELLED: 'Annulé', ATTENDED: 'Présent', ABSENT: 'Absent',
};

const PROJECT_LABEL: Record<ProjectStatus, string> = {
  SUBMITTED: 'Soumis', UNDER_REVIEW: 'En revue', ACCEPTED: 'Retenu', REJECTED: 'Non retenu',
};

const counted = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

/** Who signed up, built by hand into a CSV: names and emails stay in the admin's browser. */
function downloadCsv(title: string, rows: AdminRegistration[]) {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = [['Nom', 'Email', 'Statut', 'Inscrit le'], ...rows.map((row) => [row.name, row.email, ATTENDANCE_LABEL[row.status], row.registeredAt])];
  const blob = new Blob([`\uFEFF${lines.map((line) => line.map(quote).join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `inscrits-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

interface RegistrationsProps {
  eventId: number;
  title: string;
  hackathon: boolean;
}

function Registrations({ eventId, title, hackathon }: RegistrationsProps) {
  const list = useApi((signal) => adminApi.eventRegistrations(eventId, signal), [eventId]);
  const [statuses, setStatuses] = useState<Record<number, RegistrationStatus>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [failure, setFailure] = useState('');
  const rows = (list.data ?? []).map((row) => ({ ...row, status: statuses[row.id] ?? row.status }));
  const active = rows.filter((row) => row.status !== 'CANCELLED').length;
  const present = rows.filter((row) => row.status === 'ATTENDED').length;

  // Clicking the active choice again takes the mark back: a mistaken click is never final.
  async function mark(row: AdminRegistration, choice: 'ATTENDED' | 'ABSENT') {
    const status = row.status === choice ? 'REGISTERED' : choice;
    setBusy(row.id);
    setFailure('');
    try {
      await adminApi.markAttendance(row.id, status);
      setStatuses((current) => ({ ...current, [row.id]: status }));
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : 'Le pointage a échoué.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <p className="mb-4 max-w-3xl text-sm text-t3">
        {hackathon ? 'Le pointage est facultatif : les attestations d’un hackathon viennent des projets.' : 'Après le rendez-vous, pointe qui était là. Seuls les présents reçoivent une attestation.'}
      </p>
      <p className="mb-4 text-sm text-t2">{counted(active, 'inscrit')}, {counted(present, 'présent')}, {rows.filter((row) => row.status === 'REGISTERED').length} à pointer</p>
      <WriteToRegistrants eventId={eventId} activeCount={active} beside={(
        <button type="button" disabled={!rows.length} onClick={() => downloadCsv(title, rows)} className="btn-secondary inline-flex items-center gap-2">
          <Download className="h-4 w-4" aria-hidden />Exporter
        </button>
      )} />
      {failure && <p role="alert" className="mb-4 text-sm text-error-ink">{failure}</p>}
      <AdminState loading={list.loading} error={list.error} empty={!rows.length} emptyMessage="Personne n’est encore inscrit." onRetry={list.reload}>
        {rows.map((row) => (
          <AdminRow key={row.id}>
            <div className="min-w-0 flex-1 basis-full sm:basis-0">
              <p className="truncate text-sm font-medium text-t1">{row.name || row.email}</p>
              <p className="truncate text-xs text-t3">{row.email}, inscrit le {dateFormat.format(new Date(row.registeredAt))}</p>
            </div>
            {row.status === 'CANCELLED' ? <span className="text-xs text-t4">A annulé son inscription</span> : (
              <div className="flex items-center gap-2" role="group" aria-label={`Présence de ${row.name || row.email}`}>
                {row.status === 'REGISTERED' && <span className="mr-1 hidden text-xs text-t4 sm:inline">Non pointé</span>}
                {(['ATTENDED', 'ABSENT'] as const).map((status) => (
                  <button key={status} type="button" aria-pressed={row.status === status} disabled={busy === row.id} onClick={() => void mark(row, status)}
                    className={`min-h-9 rounded border px-3 text-xs font-medium transition-colors disabled:opacity-50 ${row.status === status
                      ? status === 'ATTENDED' ? 'border-gold-400 bg-gold-400 text-black' : 'border-line bg-noir-800 text-t1'
                      : 'border-line text-t3 hover:text-t1'}`}>
                    {row.status === status ? `${ATTENDANCE_LABEL[status]} ✓` : ATTENDANCE_LABEL[status]}
                  </button>
                ))}
              </div>
            )}
          </AdminRow>
        ))}
      </AdminState>
    </div>
  );
}

interface ProjectReviewCardProps {
  project: AdminProject;
  onSaved: (project: AdminProject) => void;
}

function ProjectReviewCard({ project, onSaved }: ProjectReviewCardProps) {
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [score, setScore] = useState(project.score?.toString() ?? '');
  const [rank, setRank] = useState(project.rank?.toString() ?? '');
  const [note, setNote] = useState(project.reviewNote ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const saved = await adminApi.reviewProject(project.id, {
        status, score: score === '' ? null : Number(score), rank: rank === '' ? null : Number(rank), note,
      });
      onSaved(saved);
      setMessage({ ok: true, text: 'Revue enregistrée.' });
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof ApiError ? cause.message : 'L’enregistrement a échoué.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="mb-3 rounded-lg border border-line-soft bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-sans text-base font-semibold tracking-normal text-t1">{project.title}</h3>
          <p className="mt-1 text-xs text-t4">Soumis le {dateFormat.format(new Date(project.submittedAt))}</p>
        </div>
        <span className="shrink-0 rounded border border-line px-2 py-0.5 text-xs text-t2">{PROJECT_LABEL[project.status]}</span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {project.team.map((member) => (
          <li key={member.id} className="max-w-full truncate rounded-full bg-noir-800 px-2.5 py-1 text-xs text-t2" title={member.email}>
            {member.name}{member.owner && <span className="text-t4"> · auteur</span>}
          </li>
        ))}
      </ul>
      <p className="mt-3 line-clamp-4 whitespace-pre-line break-words text-sm text-t2">{project.description}</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5">Dépôt<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
        {project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1.5">Démo<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4 sm:grid-cols-3">
        <label className="col-span-2 block text-xs text-t3 sm:col-span-1">Statut
          <select value={status} onChange={(event) => setStatus(event.target.value as ProjectStatus)} className="input mt-1.5">
            {(Object.keys(PROJECT_LABEL) as ProjectStatus[]).map((value) => <option key={value} value={value}>{PROJECT_LABEL[value]}</option>)}
          </select>
        </label>
        <label className="block text-xs text-t3">Note / 100
          <input type="number" min={0} max={100} inputMode="numeric" value={score} onChange={(event) => setScore(event.target.value)} className="input mt-1.5" />
        </label>
        <label className="block text-xs text-t3">Classement
          <select value={rank} onChange={(event) => setRank(event.target.value)} className="input mt-1.5">
            <option value="">—</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => <option key={value} value={value}>{value === 1 ? '1, lauréat' : value}</option>)}
          </select>
        </label>
        <label className="col-span-2 block text-xs text-t3 sm:col-span-3">Commentaire du jury (reste dans l’admin)
          <textarea rows={2} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} className="input mt-1.5" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => void save()} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />}Enregistrer</button>
        {message && <p role={message.ok ? 'status' : 'alert'} className={`text-sm ${message.ok ? 'text-success-ink' : 'text-error-ink'}`}>{message.text}</p>}
      </div>
    </article>
  );
}

function Projects({ eventId }: { eventId: number }) {
  const list = useApi((signal) => adminApi.eventProjects(eventId, signal), [eventId]);
  const [updated, setUpdated] = useState<Record<number, AdminProject>>({});
  const projects = (list.data ?? []).map((project) => updated[project.id] ?? project);

  return (
    <>
    <p className="mb-4 max-w-3xl text-sm text-t3">
      Une équipe peut modifier son projet tant qu’il est « Soumis ». Un projet « Retenu » donne droit à une attestation, et les trois premiers du classement à un badge en plus.
    </p>
    <AdminState loading={list.loading} error={list.error} empty={!projects.length} emptyMessage="Aucun projet soumis pour l’instant." onRetry={list.reload}>
      {projects.map((project) => (
        <ProjectReviewCard key={project.id} project={project} onSaved={(saved) => setUpdated((current) => ({ ...current, [saved.id]: saved }))} />
      ))}
    </AdminState>
    </>
  );
}

const SECTIONS = ['', 'projets', 'attestations'];

/** One rendez-vous after it is published: who signed up, their projects, their certificates. */
export default function AdminEventParticipants() {
  const { id = '', section = '' } = useParams();
  const eventId = Number(id);
  const event = useApi((signal) => api.event(eventId, signal), [eventId]);
  const base = `/admin/rendez-vous/${id}`;
  const projects = Boolean(event.data?.acceptsSubmissions);

  if (event.error) return <ErrorState title={event.error.message} onRetry={event.reload} />;
  if (!event.data) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  if (!SECTIONS.includes(section) || (section === 'projets' && !projects)) return <Navigate to={base} replace />;
  const { title } = event.data;
  return (
    <Workspace back={{ to: '/admin/rendez-vous', label: 'Tous les rendez-vous' }} base={base} current={section} menuLabel={title} menu={[]}
      title={<h1 className="truncate px-2 font-display text-lg font-bold text-t1 sm:text-xl" title={title}>{title}</h1>} state={<StatusBadge status={event.data.status} />}
      actions={event.data.status === 'PUBLISHED' && <Link to={eventPath(event.data)} target="_blank" className="btn-secondary">Voir sur le site</Link>}
      tabs={[{ path: '', label: 'Inscrits' }, ...(projects ? [{ path: 'projets', label: 'Projets' }] : []), { path: 'attestations', label: 'Attestations' }]}>
      {section === '' && <Registrations eventId={eventId} title={title} hackathon={projects} />}
      {section === 'projets' && <Projects eventId={eventId} />}
      {section === 'attestations' && <EventCertificates eventId={eventId} acceptsSubmissions={projects} />}
    </Workspace>
  );
}
