import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import ForecastPanel from '@/components/admin/ForecastPanel';
import { Headline } from '@/components/admin/WeeklyFigures';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';

/** The week in five figures, each against the weeks before it, then what the next ones should look like. */
export default function AdminWeek() {
  const dashboard = useApi((signal) => adminApi.dashboard(signal), []);
  const data = dashboard.data;

  return (
    <AdminSection title="Cette semaine" description="Les 7 derniers jours, comparés aux 8 semaines d’avant.">
      <AdminState loading={dashboard.loading && !data} error={dashboard.error} empty={!data} emptyMessage="Indisponible." onRetry={dashboard.reload}>
        {data && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Headline label="Membres actifs" metric={data.activeMembers} />
              <Headline label="Nouveaux membres" metric={data.newMembers} />
              <Headline label="Nouveaux abonnés à la newsletter" metric={data.newSubscribers} />
              <Headline label="Articles ouverts" metric={data.articleViews} />
              <Headline label="Articles lus jusqu’au bout" metric={data.completedReads} />
            </div>
            <ForecastPanel figures={[
              ['Membres actifs', data.activeMembers],
              ['Nouveaux membres', data.newMembers],
              ['Articles lus jusqu’au bout', data.completedReads],
            ]} />
            <p className="text-xs text-t4">« D’habitude » couvre neuf semaines ordinaires sur dix. L’équipe n’est pas comptée dans les lectures.{!data.audienceAvailable && ' La mesure d’audience ne répond pas : les lectures sont inconnues pour le moment.'}</p>
          </div>
        )}
      </AdminState>
    </AdminSection>
  );
}
