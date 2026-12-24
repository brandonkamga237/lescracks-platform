import { useState } from 'react';

import { AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import StateDot from '@/components/admin/kit/StateDot';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { adminApi } from '@/services/adminApi';
import type { AdminExamAttempt } from '@/services/types';

interface AttemptsListProps {
  examId: number;
  /** Where a copy opens. */
  base: string;
}

type Filter = 'all' | 'todo' | 'sitting' | 'done' | 'cancelled';

const toDo = (attempt: AdminExamAttempt) => (attempt.status === 'SUBMITTED' && attempt.result === null) || Boolean(attempt.result?.reviewRequestedAt);
const IS: Record<Filter, (attempt: AdminExamAttempt) => boolean> = {
  all: () => true,
  todo: toDo,
  sitting: (attempt) => attempt.status === 'IN_PROGRESS',
  done: (attempt) => attempt.result !== null,
  cancelled: (attempt) => attempt.status === 'CANCELLED',
};
const FILTERS: Array<[Filter, string]> = [['all', 'Toutes'], ['todo', 'À corriger'], ['sitting', 'En cours'], ['done', 'Résultat publié'], ['cancelled', 'Annulées']];

const dayTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function AttemptState({ attempt }: { attempt: AdminExamAttempt }) {
  if (attempt.result?.reviewRequestedAt) return <StateDot tone="todo">Relecture demandée</StateDot>;
  if (attempt.result) return <StateDot tone={attempt.result.passed ? 'online' : 'off'}>{attempt.result.passed ? 'Réussi' : 'Non réussi'}</StateDot>;
  if (attempt.status === 'IN_PROGRESS') return <StateDot tone="draft">En cours</StateDot>;
  if (attempt.status === 'CANCELLED') return <StateDot tone="off">Annulée</StateDot>;
  return <StateDot tone="todo">{attempt.graded >= attempt.toGrade ? 'Prête à publier' : 'À corriger'}</StateDot>;
}

/** Everyone who sat the exam; a click opens the copy. */
export default function AttemptsList({ examId, base }: AttemptsListProps) {
  const attempts = useApi((signal) => adminApi.examAttempts(examId, signal), [examId]);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const all = attempts.data ?? [];
  const shown = all.filter((attempt) => IS[filter](attempt) && matches(search, attempt.name, attempt.email));

  return (
    <div>
      {all.length > 0 && (
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Nom ou e-mail' }} filter={filter} onFilter={setFilter}
          filters={FILTERS.map(([key, label]) => ({ key, label, count: all.filter(IS[key]).length }))} />
      )}
      <AdminState loading={attempts.loading && !attempts.data} error={attempts.error} empty={shown.length === 0} onRetry={attempts.reload}
        emptyMessage={all.length === 0 ? 'Personne n’a encore commencé cet examen.' : 'Aucune copie ne correspond.'}>
        <RecordTable label="Copies" nameHeader="Candidat" rows={shown} rowKey={(attempt) => attempt.id} name={(attempt) => attempt.name} open={(attempt) => `${base}/${attempt.id}`}
          detail={(attempt) => `${attempt.email}${attempt.number > 1 ? `, tentative ${attempt.number}` : ''}`}
          state={(attempt) => <AttemptState attempt={attempt} />}
          columns={[
            { header: 'Questions notées', from: 'lg', numeric: true, cell: (attempt) => (attempt.status === 'SUBMITTED' ? `${attempt.graded} sur ${attempt.toGrade}` : '—') },
            { header: 'Score', numeric: true, cell: (attempt) => (attempt.result ? `${attempt.result.percent} %` : '—') },
            { header: 'Rendue', from: 'lg', cell: (attempt) => (attempt.submittedAt ? `${dayTime.format(new Date(attempt.submittedAt))}${attempt.submittedOnTime === false ? ', hors délai' : ''}` : `Commencée le ${dayTime.format(new Date(attempt.startedAt))}`) },
          ]} />
      </AdminState>
    </div>
  );
}
