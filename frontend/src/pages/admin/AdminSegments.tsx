import { useState } from 'react';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';
import type { MemberState } from '@/services/types';

const STATES: Array<{ state: MemberState; label: string; rule: string }> = [
  { state: 'NEW', label: 'Nouveaux', rule: 'Inscrits depuis moins de 7 jours.' },
  { state: 'REGULAR', label: 'Réguliers', rule: 'Venus au moins 4 jours sur les 30 derniers, dont un dans les 14 derniers.' },
  { state: 'ACTIVE', label: 'Actifs', rule: 'Venus dans les 14 derniers jours.' },
  { state: 'SLIPPING', label: 'En perte', rule: 'Absents depuis 15 à 60 jours : c’est le moment de les relancer.' },
  { state: 'DORMANT', label: 'Endormis', rule: 'Absents depuis plus de 60 jours.' },
  { state: 'NEVER_RETURNED', label: 'Jamais revenus', rule: 'Pas revenus depuis le jour de leur inscription.' },
  { state: 'UNKNOWN', label: 'Pas encore mesurés', rule: 'Inscrits avant le début de la mesure et pas revus depuis.' },
];

const day = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** Who is where: each member in one state, so that each state can be acted on. */
export default function AdminSegments() {
  const segments = useApi((signal) => adminApi.segments(signal), []);
  const [chosen, setChosen] = useState<MemberState | null>(null);
  const data = segments.data;
  const count = (state: MemberState) => data?.members.filter((member) => member.state === state).length ?? 0;
  // Opens on those who are slipping, the ones something can still be done for.
  const state = chosen ?? (['SLIPPING', 'NEVER_RETURNED', 'REGULAR', 'ACTIVE', 'NEW'] as const).find(count) ?? 'UNKNOWN';
  const members = data?.members.filter((member) => member.state === state) ?? [];

  return (
    <AdminSection title="Segments" description="Chaque membre à sa place, selon sa dernière visite et la fréquence de ses visites.">
      <AdminState loading={segments.loading} error={segments.error} empty={!data?.members.length} emptyMessage="Aucun membre pour le moment." onRetry={segments.reload}>
        {data && (
          <>
            <p className="mb-4 text-sm text-t3">
              {data.measuredSince ? `Visites mesurées depuis le ${day(data.measuredSince)}.` : 'Aucune visite n’est encore mesurée.'}
              {!data.predicting && ' La probabilité d’être toujours là apparaîtra quand assez de membres auront été suivis.'}
            </p>
            <div role="group" aria-label="Segment" className="mb-3 flex flex-wrap gap-2">
              {STATES.map((item) => (
                <button key={item.state} type="button" aria-pressed={state === item.state} onClick={() => setChosen(item.state)}
                  className={`min-h-9 rounded border px-3 text-xs font-medium transition-colors ${state === item.state ? 'border-gold-400/40 bg-gold-400/10 text-gold-ink' : 'border-line text-t3 hover:text-t1'}`}>
                  {item.label} <span className="ml-1 tabular-nums">{count(item.state)}</span>
                </button>
              ))}
            </div>
            <p className="mb-3 text-xs text-t3">{STATES.find((item) => item.state === state)!.rule}</p>
            {members.length === 0 ? (
              <p className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Personne dans ce segment.</p>
            ) : (
              <ul className="overflow-hidden rounded-lg border border-line-soft bg-card">
                {members.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line-soft px-4 py-3 last:border-0">
                    <span className="min-w-0 flex-1 basis-full sm:basis-auto">
                      <span className="block truncate text-sm font-medium text-t1">{member.name}</span>
                      {member.name !== member.email && <span className="block truncate text-xs text-t3">{member.email}</span>}
                    </span>
                    <span className="text-xs text-t3 sm:w-40">{member.lastActive ? `Vu le ${day(member.lastActive)}` : 'Aucune visite mesurée'}</span>
                    <span className="text-xs tabular-nums text-t3 sm:w-28">{member.activeDays} j actifs sur 30</span>
                    {member.there !== null && <span className="text-xs tabular-nums text-t2 sm:w-24">{percent(member.there)} toujours là</span>}
                    <a href={`mailto:${member.email}`} className="ml-auto text-xs font-medium text-gold-ink hover:underline">Écrire</a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
