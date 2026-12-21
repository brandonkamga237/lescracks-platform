import { useState } from 'react';

import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminExamRegistration, ExamRegistrationStatus } from '@/services/types';

interface RegistrationsPanelProps {
  examId: number;
}

const LABELS: Record<ExamRegistrationStatus, string> = {
  PENDING: 'En attente',
  OPEN: 'Accès ouvert',
  REFUSED: 'Refusée',
  WITHDRAWN: 'Retirée',
  SITTING: 'Épreuve commencée',
};

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** The members who asked to sit this exam; opening an access is the team's decision and sends the candidate an email. */
export default function RegistrationsPanel({ examId }: RegistrationsPanelProps) {
  const registrations = useApi((signal) => adminApi.examRegistrations(examId, signal), [examId]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [failure, setFailure] = useState('');

  if (registrations.error) return <ErrorState title={registrations.error.message} onRetry={registrations.reload} />;
  if (!registrations.data) return <p role="status" className="py-8 text-center text-sm text-t3">Chargement…</p>;
  const rows = registrations.data;

  async function decide(row: AdminExamRegistration, decision: 'open' | 'refuse') {
    setBusyId(row.id);
    setFailure('');
    try {
      await (decision === 'open' ? adminApi.openExamAccess(examId, row.id) : adminApi.refuseExamRegistration(examId, row.id));
      registrations.reload();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) return <p className="py-8 text-center text-sm text-t3">Personne ne s’est encore inscrit à cet examen.</p>;

  return (
    <div className="max-w-3xl space-y-3">
      {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
      <ul className="divide-y divide-line-soft rounded-card border border-line-soft">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-semibold text-t1">{row.name}</p>
              <p className="truncate text-t3">{row.email} · inscrit le {dayFormat.format(new Date(row.createdAt))}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-t2">
                {LABELS[row.status]}{row.status === 'OPEN' && row.variant ? ` · variante ${row.variant}` : ''}
              </span>
              {row.status === 'PENDING' && (
                <>
                  <button type="button" className="btn-primary" disabled={busyId === row.id} onClick={() => void decide(row, 'open')}>Ouvrir l’accès</button>
                  <button type="button" className="btn-secondary" disabled={busyId === row.id} onClick={() => void decide(row, 'refuse')}>Refuser</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
