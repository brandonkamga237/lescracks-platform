import { useState } from 'react';

import { AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import StateDot from '@/components/admin/kit/StateDot';
import type { StateTone } from '@/components/admin/kit/StateDot';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminExamRegistration, ExamRegistrationStatus } from '@/services/types';

interface RegistrationsPanelProps {
  examId: number;
  /** Someone was let in or refused: the counts around are out of date. */
  onChanged: () => void;
}

const STATES: Record<ExamRegistrationStatus, { label: string; tone: StateTone }> = {
  PENDING: { label: 'En attente', tone: 'todo' },
  OPEN: { label: 'Accès ouvert', tone: 'online' },
  SITTING: { label: 'Épreuve commencée', tone: 'online' },
  REFUSED: { label: 'Refusé', tone: 'off' },
  WITHDRAWN: { label: 'Désinscrit', tone: 'off' },
};

type Filter = 'all' | 'PENDING' | 'OPEN' | 'SITTING' | 'gone';

const IS: Record<Filter, (row: AdminExamRegistration) => boolean> = {
  all: () => true,
  PENDING: (row) => row.status === 'PENDING',
  OPEN: (row) => row.status === 'OPEN',
  SITTING: (row) => row.status === 'SITTING',
  gone: (row) => row.status === 'REFUSED' || row.status === 'WITHDRAWN',
};
const FILTERS: Array<[Filter, string]> = [['all', 'Tous'], ['PENDING', 'En attente'], ['OPEN', 'Accès ouvert'], ['SITTING', 'Commencé'], ['gone', 'Refusés ou partis']];

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** Who signed up for this exam; letting someone in is the team's decision and sends them an email. */
export default function RegistrationsPanel({ examId, onChanged }: RegistrationsPanelProps) {
  const registrations = useApi((signal) => adminApi.examRegistrations(examId, signal), [examId]);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [failure, setFailure] = useState('');
  const all = registrations.data ?? [];
  const shown = all.filter((row) => IS[filter](row) && matches(search, row.name, row.email));

  async function decide(row: AdminExamRegistration, decision: 'open' | 'refuse') {
    setBusyId(row.id);
    setFailure('');
    try {
      await (decision === 'open' ? adminApi.openExamAccess(examId, row.id) : adminApi.refuseExamRegistration(examId, row.id));
      registrations.reload();
      onChanged();
    } catch (error) {
      setFailure(`${row.name} : ${error instanceof ApiError ? error.message : 'l’action a échoué. Réessaie.'}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      {all.length > 0 && (
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Nom ou e-mail' }} filter={filter} onFilter={setFilter}
          filters={FILTERS.map(([key, label]) => ({ key, label, count: all.filter(IS[key]).length }))} />
      )}
      {failure && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}
      <AdminState loading={registrations.loading && !registrations.data} error={registrations.error} empty={shown.length === 0} onRetry={registrations.reload}
        emptyMessage={all.length === 0 ? 'Personne ne s’est encore inscrit.' : 'Personne ne correspond.'}>
        <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {shown.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-60">
                <p className="truncate text-sm font-medium text-t1">{row.name}</p>
                <p className="truncate text-xs text-t3">{row.email}, inscrit le {day.format(new Date(row.createdAt))}</p>
              </div>
              <div className="sm:w-48">
                <StateDot tone={STATES[row.status].tone}>{STATES[row.status].label}</StateDot>
                {row.variant && <p className="text-xs text-t3">Variante {row.variant}</p>}
              </div>
              <div className="flex w-full gap-2 empty:hidden sm:w-60 sm:justify-end sm:empty:block">
                {row.status === 'PENDING' && (
                  <>
                    <button type="button" className="btn-secondary" disabled={busyId === row.id} onClick={() => void decide(row, 'refuse')}>Refuser</button>
                    <button type="button" className="btn-primary" disabled={busyId === row.id} onClick={() => void decide(row, 'open')}>Ouvrir l’accès</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </AdminState>
    </div>
  );
}
