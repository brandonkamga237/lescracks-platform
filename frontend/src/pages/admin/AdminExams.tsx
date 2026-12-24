import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AdminConfirm, AdminSection, AdminState } from '@/components/admin/AdminTable';
import { deletionText, hasCandidates } from '@/components/admin/exam/examActions';
import CreateDialog from '@/components/admin/kit/CreateDialog';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import StateDot from '@/components/admin/kit/StateDot';
import { Eye, ExternalLink, EyeOff, Pencil, Plus, Send, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { afterSaves } from '@/lib/pendingSave';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { ExamSummary } from '@/services/types';

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

type Filter = 'all' | 'todo' | 'online' | 'draft' | 'off';

const waiting = (exam: ExamSummary) => exam.activity.toGrade + exam.activity.waiting;
const online = (exam: ExamSummary) => exam.publishedNumber !== null && !exam.retired;
const IS: Record<Filter, (exam: ExamSummary) => boolean> = {
  all: () => true,
  todo: (exam) => waiting(exam) > 0,
  online,
  draft: (exam) => exam.publishedNumber === null,
  off: (exam) => exam.retired,
};
const LABELS: Array<[Filter, string]> = [['all', 'Tous'], ['todo', 'À traiter'], ['online', 'En ligne'], ['draft', 'Brouillons'], ['off', 'Hors ligne']];

function ExamState({ exam }: { exam: ExamSummary }) {
  if (exam.retired) return <StateDot tone="off">Hors ligne</StateDot>;
  return exam.publishedNumber === null ? <StateDot tone="draft">Brouillon</StateDot> : <StateDot tone="online">En ligne</StateDot>;
}

function Waiting({ exam }: { exam: ExamSummary }) {
  const { toGrade, waiting: people } = exam.activity;
  if (toGrade + people === 0) return <span className="text-t4">Rien</span>;
  return (
    <span className="text-gold-ink">
      {[toGrade > 0 && `${toGrade} copie${toGrade > 1 ? 's' : ''}`, people > 0 && `${people} inscription${people > 1 ? 's' : ''}`].filter(Boolean).join(', ')}
    </span>
  );
}

export default function AdminExams() {
  const exams = useApi((signal) => afterSaves(() => adminApi.exams(signal)), []);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [removing, setRemoving] = useState<ExamSummary | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const all = exams.data ?? [];
  const shown = all.filter((exam) => IS[filter](exam) && matches(search, exam.title));

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try { await work(); setNotice(done); setRemoving(null); exams.reload(); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); }
    finally { setBusy(false); }
  }

  const base = (exam: ExamSummary) => `/admin/examens/${exam.id}`;

  return (
    <AdminSection title="Examens" action={<button type="button" className="btn-primary" onClick={() => setParams({ nouveau: '1' })}><Plus className="h-4 w-4" aria-hidden />Nouvel examen</button>}>
      {all.length > 0 && (
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Chercher un examen' }} filter={filter} onFilter={setFilter}
          filters={LABELS.map(([key, label]) => ({ key, label, count: all.filter(IS[key]).length }))} />
      )}
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      {failure && !removing && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      <AdminState loading={exams.loading && !exams.data} error={exams.error} empty={shown.length === 0} onRetry={exams.reload}
        emptyMessage={all.length === 0 ? 'Aucun examen pour le moment.' : 'Aucun examen ne correspond.'}>
        <RecordTable label="Examens" nameHeader="Examen" rows={shown} rowKey={(exam) => exam.id} name={(exam) => exam.title} open={base}
          detail={(exam) => `Modifié le ${day.format(new Date(exam.updatedAt))}${exam.hasDraft && exam.publishedNumber ? ', changements non publiés' : ''}`}
          state={(exam) => <ExamState exam={exam} />} brief={(exam) => exam.activity.toGrade + exam.activity.waiting > 0 && <Waiting exam={exam} />}
          columns={[
            { header: 'À traiter', cell: (exam) => <Waiting exam={exam} /> },
            { header: 'En cours', from: 'xl', numeric: true, cell: (exam) => exam.activity.sitting },
            { header: 'Réussis', from: 'lg', numeric: true, cell: ({ activity }) => (activity.passed + activity.failed === 0 ? '—' : `${activity.passed} sur ${activity.passed + activity.failed}`) },
            { header: 'Variantes libres', from: 'lg', numeric: true, cell: ({ activity }) => (activity.variants === 0 ? '—' : `${activity.freeVariants} sur ${activity.variants}`) },
          ]}
          menu={(exam) => [
            { label: 'Modifier', icon: Pencil, onSelect: () => navigate(base(exam)) },
            { label: 'Voir comme un candidat', icon: Eye, onSelect: () => navigate(`${base(exam)}/apercu`) },
            ...(online(exam) ? [
              { label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`/examens/${exam.slug}`, '_blank', 'noopener') },
              { label: 'Mettre hors ligne', icon: EyeOff, disabled: busy, onSelect: () => void run(() => adminApi.retireExam(exam.id), `« ${exam.title} » est hors ligne.`) },
            ] : []),
            ...(exam.retired ? [{ label: 'Remettre en ligne', icon: Send, disabled: busy, onSelect: () => void run(() => adminApi.reopenExam(exam.id), `« ${exam.title} » est de nouveau en ligne.`) }] : []),
            { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => { setFailure(null); setRemoving(exam); } },
          ]} />
      </AdminState>

      <CreateDialog open={params.has('nouveau')} title="Nouvel examen" description="Il commence en brouillon : personne ne le voit avant que tu le publies." placeholder="Ex. Les commandes Linux au quotidien" maxLength={200}
        onClose={() => setParams({})} onCreate={async (title) => { const created = await adminApi.createExam(title); navigate(`/admin/examens/${created.id}/questions`); }} />
      <AdminConfirm open={removing !== null} title="Supprimer cet examen ?" busy={busy} error={failure}
        description={removing ? deletionText(removing.title, removing.activity) : ''} typed={removing && hasCandidates(removing.activity) ? removing.title : undefined}
        onCancel={() => { setRemoving(null); setFailure(null); }}
        onConfirm={() => { if (removing) void run(() => adminApi.deleteExam(removing.id), `« ${removing.title} » est supprimé.`); }} />
    </AdminSection>
  );
}
