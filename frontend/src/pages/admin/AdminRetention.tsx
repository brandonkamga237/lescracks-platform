import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { Panel } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';

const WINDOWS: Record<number, string> = {
  1: 'La première semaine',
  8: 'Entre 8 et 30 jours',
  31: 'Entre 31 et 60 jours',
};

/** Who comes back after signing up, and whether the latest sign-ups stay better than the earlier ones. */
export default function AdminRetention() {
  const returns = useApi((signal) => adminApi.retention(signal), []);
  const data = returns.data;
  const cohorts = data?.retention.cohorts ?? [];
  const weeks = Math.max(0, ...cohorts.map((cohort) => cohort.returned.length));

  return (
    <AdminSection title="Rétention" description="Combien de membres reviennent après leur inscription.">
      <AdminState loading={returns.loading} error={returns.error} empty={!data} emptyMessage="Indisponible." onRetry={returns.reload}>
        {data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {data.retention.windows.map((window) => (
                <div key={window.from} className="rounded-lg border border-line-soft bg-card p-4">
                  <p className="text-xs text-t3">{WINDOWS[window.from]}</p>
                  <p className="mt-1 font-display text-3xl font-bold text-t1">{window.members ? percent(window.returned / window.members) : '—'}</p>
                  <p className="mt-1 text-xs text-t3">
                    {window.members ? `${window.returned} revenus sur ${window.members}` : `Il faut des membres suivis depuis ${window.to} jours.`}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Panel title="Semaine d’inscription par semaine d’inscription" subtitle="Part des inscrits d’une semaine revenus chacune des semaines suivantes">
                {cohorts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-t3">Le tableau se remplit deux semaines après les premières inscriptions mesurées.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[32rem] text-xs">
                      <thead>
                        <tr className="text-t3">
                          <th scope="col" className="py-2 text-left font-medium">Inscrits la semaine du</th>
                          <th scope="col" className="px-2 text-right font-medium">Membres</th>
                          {Array.from({ length: weeks }, (_, index) => <th key={index} scope="col" className="px-1 text-center font-medium">S{index + 1}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {cohorts.map((cohort) => (
                          <tr key={cohort.week} className="border-t border-line-soft">
                            <th scope="row" className="py-2 text-left font-normal text-t2">{new Date(`${cohort.week}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</th>
                            <td className="px-2 text-right tabular-nums text-t2">{cohort.members}</td>
                            {Array.from({ length: weeks }, (_, index) => {
                              const returned = cohort.returned[index];
                              const share = returned === undefined ? null : returned / cohort.members;
                              return (
                                <td key={index} className="px-1 py-1 text-center tabular-nums text-t1"
                                  // The deeper the amber, the more of them came back: the value is only known at run time.
                                  style={share === null ? undefined : { backgroundColor: `rgb(245 184 61 / ${0.06 + share * 0.5})` }}>
                                  {share === null ? '' : percent(share)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>
            <p className="mt-3 text-xs text-t3">
              {data.measuredSince
                ? `Seuls comptent les membres inscrits depuis le ${new Date(`${data.measuredSince}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}, début de la mesure.`
                : 'Aucune visite n’est encore mesurée.'}
            </p>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
