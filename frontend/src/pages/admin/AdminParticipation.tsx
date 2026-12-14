import { Link } from 'react-router-dom';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { Panel } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

function rate(part: number, whole: number) {
  if (whole <= 0) return '—';
  const value = (part / whole) * 100;
  return `${value < 1 && part > 0 ? '< 1' : Math.round(value)} %`;
}

interface StepProps {
  label: string;
  value: number;
  /** Share of the previous step, shown under the figure. */
  from?: { value: number; label: string };
}

function Step({ label, value, from }: StepProps) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-xl font-semibold tabular-nums text-t1">{value.toLocaleString('fr-FR')}</p>
      <p className="text-xs text-t3">{label}</p>
      {from && <p className="mt-0.5 text-[11px] font-semibold text-gold-ink">{rate(value, from.value)} {from.label}</p>}
    </div>
  );
}

/** How far people go with each rendez-vous, from opening its page to showing up or handing in a project. */
export default function AdminParticipation() {
  const conversions = useApi((signal) => adminApi.conversions(30, signal), []);
  const data = conversions.data;

  return (
    <AdminSection title="Participation" description="Des vues à la présence, rendez-vous par rendez-vous.">
      <AdminState loading={conversions.loading} error={conversions.error} empty={!data} emptyMessage="Indisponible." onRetry={conversions.reload}>
        {data && (
          <Panel title="De la vue à la participation" subtitle="Personnes qui ont ouvert la page, se sont inscrites, puis sont venues ou ont rendu un projet">
            {data.events.length === 0 ? <p className="py-8 text-center text-sm text-t3">Aucun rendez-vous publié.</p> : (
              <ul className="divide-y divide-line-soft">
                {data.events.map((event) => (
                  <li key={event.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))] sm:items-center">
                    <div className="min-w-0">
                      <Link to={`/admin/rendez-vous/${event.id}`} className="link block truncate text-sm">{event.title}</Link>
                      <p className="text-xs text-t4">{dayFormat.format(new Date(event.startDate))}</p>
                    </div>
                    <Step label="vues de la page" value={event.views} />
                    <Step label="inscrits" value={event.registrations} from={{ value: event.views, label: 'des visiteurs' }} />
                    {event.acceptsSubmissions
                      ? <Step label="projets rendus" value={event.projects} from={{ value: event.registrations, label: 'des inscrits' }} />
                      : <Step label="présents" value={event.attended} from={{ value: event.registrations, label: 'des inscrits' }} />}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </AdminState>
    </AdminSection>
  );
}
