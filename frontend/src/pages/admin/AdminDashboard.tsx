import { Link } from 'react-router-dom';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import ForecastPanel from '@/components/admin/ForecastPanel';
import { Headline, VerdictChip, WeekBars } from '@/components/admin/WeeklyFigures';
import { Panel } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { dashboardNotes, usualText } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';

const ACTIVITY_WAITING = 'Se compte depuis la mise en ligne du suivi ; comparaison après quatre semaines.';
const WAITING = 'Comparaison dès quatre semaines de mesure.';

/** The whole platform in one screen: what moved this week, what is usual, and where to look next. */
export default function AdminDashboard() {
  const dashboard = useApi((signal) => adminApi.dashboard(signal), []);
  const data = dashboard.data;

  return (
    <AdminSection title="Tableau de bord" description="Les 7 derniers jours, comparés aux 8 semaines d’avant.">
      <AdminState loading={dashboard.loading} error={dashboard.error} empty={!data} emptyMessage="Indisponible." onRetry={dashboard.reload}>
        {data && (
          <>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
              <Headline label="Membres actifs" metric={data.activeMembers} waiting={ACTIVITY_WAITING} />
              <Headline label="Nouveaux membres" metric={data.newMembers} waiting={WAITING} />
              <Headline label="Articles lus jusqu’au bout" metric={data.completedReads} waiting={WAITING} />
            </div>

            <ForecastPanel className="mt-4" figures={[
              ['Membres actifs', data.activeMembers],
              ['Nouveaux membres', data.newMembers],
              ['Articles lus jusqu’au bout', data.completedReads],
            ]} />

            <Panel className="mt-4" title="Le reste de la plateforme" subtitle="Le même repère pour chaque domaine">
              <ul className="divide-y divide-line-soft">
                {([
                  ['Contenus', 'Consultations d’articles', data.articleViews, '/admin/contenus'],
                  ['Diffusion', 'Nouveaux abonnés', data.newSubscribers, '/admin/diffusion'],
                ] as const).map(([domain, label, metric, to]) => (
                  <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 md:grid-cols-[6rem_minmax(0,1fr)_4rem_6rem_8rem_auto]">
                    <span className="hidden text-xs text-t4 md:block">{domain}</span>
                    <Link to={to} className="link min-w-0 text-sm">{label}</Link>
                    <span className="text-right font-mono text-sm font-semibold tabular-nums text-t1">{metric.current?.toLocaleString('fr-FR') ?? '—'}</span>
                    <span className="text-xs text-t4">Habituel : {usualText(metric)}</span>
                    <WeekBars metric={metric} label={label} className="h-7" />
                    <span className="justify-self-end"><VerdictChip verdict={metric.verdict} /></span>
                  </li>
                ))}
                <li className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="text-sm"><span className="hidden w-24 text-xs text-t4 md:inline-block">Rendez-vous</span><Link to="/admin/rendez-vous" className="link">À venir</Link></span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-t1">{data.upcomingEvents === 0 ? 'aucun' : data.upcomingEvents}</span>
                </li>
              </ul>
            </Panel>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Panel title="À signaler" subtitle="Les vrais changements, puis ce qui attend">
                {dashboardNotes(data).length === 0 ? <p className="text-sm text-t3">Rien d’inhabituel cette semaine.</p> : (
                  <ul className="space-y-3 text-sm leading-relaxed text-t2">
                    {dashboardNotes(data).map((note) => (
                      <li key={note.text}>{note.text}{note.to && <> <Link to={note.to} className="link">{note.action}</Link></>}</li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="Quoi écrire ensuite" subtitle="Les thèmes que les membres demandent et que tu couvres peu">
                {data.writeNext.length === 0 ? <p className="text-sm text-t3">Les membres n’ont pas encore dit ce qui les intéresse.</p> : (
                  <ul className="divide-y divide-line-soft">
                    {data.writeNext.map((gap) => (
                      <li key={gap.theme} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="font-medium text-t1">{gap.theme}</span>
                        <span className="text-xs text-t3">{gap.interested} intéressé{gap.interested > 1 ? 's' : ''} · {gap.articles} article{gap.articles > 1 ? 's' : ''}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-t4">« Habituel » : là où tombe une semaine ordinaire, neuf fois sur dix. En dehors, c’est un changement et non du hasard. L’équipe n’est pas comptée dans les lectures.</p>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
