import { useState } from 'react';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { BarList, Panel, PeriodSelect } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';

/** What brings new members. Read from the platform's own data, so it works without the audience counter. */
export default function AdminAcquisition() {
  const [days, setDays] = useState(30);
  const conversions = useApi((signal) => adminApi.conversions(days, signal), [days]);
  const data = conversions.data;
  const signups = data?.signupsBySource.reduce((sum, item) => sum + item.count, 0) ?? 0;

  return (
    <AdminSection title="Acquisition" description="Par où arrivent les nouveaux membres, et quelle page les décide."
      action={<PeriodSelect value={days} onChange={setDays} />}>
      <AdminState loading={conversions.loading} error={conversions.error} empty={!data} emptyMessage="Indisponible." onRetry={conversions.reload}>
        {data && (
          <>
            <p className="mb-4 text-sm text-t3">{signups.toLocaleString('fr-FR')} inscription{signups > 1 ? 's' : ''} sur la période.</p>
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Par où ils sont arrivés" subtitle="Le canal qui a amené chaque nouveau membre">
                {data.signupsBySource.length ? <BarList items={data.signupsBySource} /> : (
                  <p className="py-8 text-center text-sm text-t3">Aucune inscription sur la période.</p>
                )}
              </Panel>
              <Panel title="Les pages qui font s’inscrire" subtitle="Première page vue par les nouveaux membres">
                {data.signupsByLandingPage.length ? <BarList items={data.signupsByLandingPage} format={(path) => path === '/' ? 'Accueil' : path} /> : (
                  <p className="py-8 text-center text-sm text-t3">Pas encore de donnée.</p>
                )}
              </Panel>
            </div>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
