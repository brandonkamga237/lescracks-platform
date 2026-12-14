import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { PeriodSelect } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';

/** What the latest members have done since signing up: separate rates, not steps to climb in order. */
export default function AdminActivation() {
  const [days, setDays] = useState(30);
  const activation = useApi((signal) => adminApi.activation(days, signal), [days]);
  const data = activation.data;
  const rates = data ? [
    { label: 'Ont confirmé leur adresse', count: data.confirmed },
    { label: 'Ont répondu aux questions de bienvenue, ou les ont reportées', count: data.onboarded },
    { label: 'Sont revenus au moins un jour après leur inscription', count: data.returned },
    { label: 'Ont ouvert un article en étant connectés', count: data.opened },
  ] : [];
  const unconfirmed = data ? data.signedUp - data.confirmed : 0;

  return (
    <AdminSection title="Activation" description="Ce que les nouveaux membres ont fait depuis leur inscription."
      action={<PeriodSelect value={days} onChange={setDays} />}>
      <AdminState loading={activation.loading} error={activation.error} empty={!data?.signedUp}
        emptyMessage="Aucune inscription sur la période." onRetry={activation.reload}>
        {data && (
          <>
            <p className="mb-4 text-sm text-t3">{data.signedUp.toLocaleString('fr-FR')} inscription{data.signedUp > 1 ? 's' : ''} sur la période.</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {rates.map((rate) => (
                <li key={rate.label} className="rounded-lg border border-line-soft bg-card p-4">
                  <p className="text-xs text-t3">{rate.label}</p>
                  <p className="mt-1 font-display text-3xl font-bold text-t1">{percent(rate.count / data.signedUp)}</p>
                  <p className="mt-1 text-xs text-t3">{rate.count} sur {data.signedUp}</p>
                </li>
              ))}
            </ul>
            {unconfirmed > 0 && (
              <p className="mt-4 text-sm text-t2">
                {unconfirmed} {unconfirmed > 1 ? 'n’ont pas confirmé leur' : 'n’a pas confirmé son'} adresse.{' '}
                <Link to="/admin/membres" className="font-medium text-gold-ink hover:underline">Renvoyer le message depuis la liste</Link>
              </p>
            )}
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
