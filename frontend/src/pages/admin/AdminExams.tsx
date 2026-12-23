import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AdminAction, AdminConfirm, AdminRow, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import { Pencil, Plus, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { examAlerts, examFigures } from '@/lib/examActivity';
import { afterSaves } from '@/lib/pendingSave';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { ExamSummary } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

export default function AdminExams() {
  const exams = useApi((signal) => afterSaves(() => adminApi.exams(signal)), []);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [pending, setPending] = useState<ExamSummary | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = exams.data ?? [];
  const todo = list.map((exam) => ({ exam, alerts: examAlerts(exam.activity, exam.publishedNumber !== null && !exam.retired) })).filter((line) => line.alerts.length > 0);

  async function create() {
    setBusy(true);
    setFailure(null);
    try { navigate(`/admin/examens/${(await adminApi.createExam(title.trim())).id}`); }
    catch (error) { setFailure(messageOf(error)); setBusy(false); }
  }

  async function remove(id: number) {
    setBusy(true);
    setFailure(null);
    try { await adminApi.deleteExam(id); setPending(null); exams.reload(); }
    catch (error) { setFailure(messageOf(error)); }
    finally { setBusy(false); }
  }

  return (
    <AdminSection title="Examens" description="Compose une épreuve, publie une version, puis elle pourra être passée et certifiée.">
      <form onSubmit={(event) => { event.preventDefault(); if (title.trim() && !busy) void create(); }} className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-line-soft bg-card p-5">
        <label className="min-w-64 flex-1 text-sm text-t2">Titre du nouvel examen
          <input maxLength={200} value={title} placeholder="Ex. Maîtriser la manipulation des fichiers sous Linux" className="input mt-2" onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button type="submit" className="btn-primary" disabled={busy || !title.trim()}><Plus className="h-4 w-4" aria-hidden />Créer</button>
      </form>

      {todo.length > 0 && (
        <section aria-label="À faire" className="mb-6 rounded-lg border border-gold-400/40 bg-gold-400/10 p-4">
          <h2 className="text-sm font-semibold text-t1">À faire</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {todo.map(({ exam, alerts }) => (
              <li key={exam.id}>
                <button type="button" className="text-left text-t2 hover:text-t1" onClick={() => navigate(`/admin/examens/${exam.id}`)}>
                  <span className="font-medium text-t1">{exam.title}</span> : {alerts.join(', ')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {failure && !pending && <p role="alert" className="mb-5 rounded-lg border border-error/40 p-4 text-sm text-t1">{failure}</p>}

      <AdminState loading={exams.loading && !exams.data} error={exams.error} empty={!list.length} emptyMessage="Aucun examen. Donne un titre au premier." onRetry={exams.reload}>
        {list.map((exam) => (
          <AdminRow key={exam.id}>
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-base font-semibold leading-snug tracking-normal text-t1">{exam.title}</h2>
              <p className="mt-1 text-xs text-t3">
                {exam.publishedNumber ? `Version ${exam.publishedNumber} ${exam.retired ? 'hors ligne' : 'publiée'}${exam.hasDraft ? ' · modifications en cours' : ''}` : 'Jamais publié'}
                {' · '}modifié le {dateFormat.format(new Date(exam.updatedAt))}
              </p>
              {examFigures(exam.activity) && <p className="mt-1 text-xs text-t2">{examFigures(exam.activity)}</p>}
              {examAlerts(exam.activity, exam.publishedNumber !== null && !exam.retired).length > 0 && <p className="mt-1 text-xs font-medium text-gold-ink">{examAlerts(exam.activity, exam.publishedNumber !== null && !exam.retired).join(' · ')}</p>}
            </div>
            {exam.retired
              ? <span className="inline-flex shrink-0 rounded border border-line-soft bg-noir-800 px-3 py-1 text-xs font-medium text-t3">Hors ligne</span>
              : <StatusBadge status={exam.publishedNumber ? 'PUBLISHED' : 'DRAFT'} />}
            <div className="flex gap-2" role="group" aria-label={`Actions pour ${exam.title}`}>
              <AdminAction icon={Pencil} label="Ouvrir" disabled={busy} onClick={() => navigate(`/admin/examens/${exam.id}`)} />
              {!exam.publishedNumber && <AdminAction icon={Trash2} label="Supprimer" danger disabled={busy} onClick={() => { setFailure(null); setPending(exam); }} />}
            </div>
          </AdminRow>
        ))}
      </AdminState>

      <AdminConfirm
        open={!!pending}
        title="Supprimer cet examen ?"
        description={pending ? `« ${pending.title} » et son brouillon seront perdus.` : ''}
        busy={busy}
        error={failure}
        onCancel={() => { setPending(null); setFailure(null); }}
        onConfirm={() => { if (pending) void remove(pending.id); }}
      />
    </AdminSection>
  );
}
