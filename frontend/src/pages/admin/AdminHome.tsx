import { Link } from 'react-router-dom';

import { AdminSection } from '@/components/admin/AdminTable';
import { Panel } from '@/components/admin/viz';
import { Verdict } from '@/components/admin/WeeklyFigures';
import { ArrowRight, BookOpen, BookStack, CalendarDays, Check, GraduationCap } from '@/components/icons';
import type { IconType } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { inboxLines } from '@/lib/adminInbox';
import { adminApi } from '@/services/adminApi';

const CREATE: Array<{ label: string; to: string; icon: IconType }> = [
  { label: 'Article', to: '/admin/articles/nouveau', icon: BookOpen },
  { label: 'Cours', to: '/admin/cours?nouveau=1', icon: BookStack },
  { label: 'Examen', to: '/admin/examens?nouveau=1', icon: GraduationCap },
  { label: 'Rendez-vous', to: '/admin/rendez-vous?nouveau=1', icon: CalendarDays },
];

const line = 'flex min-h-12 items-center justify-between gap-4 py-2 text-sm';

/** What waits for a decision first, then what is online and how the week goes. */
export default function AdminHome() {
  const dashboard = useApi((signal) => adminApi.dashboard(signal), [], 'admin:home:dashboard');
  const overview = useApi((signal) => adminApi.overview(signal), [], 'admin:home:overview');
  const exams = useApi((signal) => adminApi.exams(signal), [], 'admin:menu:exams');
  const courses = useApi((signal) => adminApi.courses(signal), [], 'admin:home:courses');
  const reported = useApi((signal) => adminApi.comments(true, 0, signal), [], 'admin:menu:comments');
  const error = dashboard.error ?? exams.error ?? reported.error;
  const ready = Boolean(dashboard.data && exams.data && reported.data);
  const inbox = ready ? inboxLines(exams.data!, reported.data!.totalElements, dashboard.data) : [];
  const courseRows = courses.data?.content;
  const week = dashboard.data;

  const contents = [
    { label: 'Articles', to: '/admin/articles', online: overview.data && (overview.data.resourcesByStatus.PUBLISHED ?? 0), drafts: overview.data && (overview.data.resourcesByStatus.DRAFT ?? 0) },
    { label: 'Cours', to: '/admin/cours', online: courseRows?.filter((course) => course.status === 'PUBLISHED').length, drafts: courseRows?.filter((course) => course.status === 'DRAFT').length },
    { label: 'Examens', to: '/admin/examens', online: exams.data?.filter((exam) => exam.publishedNumber !== null && !exam.retired).length, drafts: exams.data?.filter((exam) => exam.publishedNumber === null).length },
    { label: 'Rendez-vous à venir', to: '/admin/rendez-vous', online: overview.data?.eventsUpcoming, drafts: overview.data && (overview.data.eventsByStatus.DRAFT ?? 0) },
  ];

  return (
    <AdminSection title="Accueil" action={(
      <div role="group" aria-label="Créer" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
        <span className="col-span-2 sm:mr-1 text-sm text-t3 sm:inline">Créer</span>
        {CREATE.map(({ label, to, icon: Icon }) => <Link key={to} to={to} className="btn-secondary"><Icon className="h-4 w-4" aria-hidden />{label}</Link>)}
      </div>
    )}>
      <div className="space-y-4">
        <Panel title="À traiter">
          {error ? <ErrorState title={error.message} onRetry={() => { dashboard.reload(); exams.reload(); reported.reload(); }} />
            : !ready ? <p role="status" className="text-sm text-t3">Chargement…</p>
              : inbox.length === 0 ? <p className="flex items-center gap-3 text-sm text-t2"><Check className="h-4 w-4 text-success-ink" aria-hidden />Rien ne t’attend pour le moment.</p>
                : (
                  <ul className="divide-y divide-line-soft">
                    {inbox.map((item) => (
                      <li key={item.key}>
                        <Link to={item.to} className="group flex min-h-14 items-center gap-4 py-2 text-sm">
                          <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${item.urgent ? 'bg-gold-400' : 'bg-t4'}`} />
                          <span className="min-w-0 flex-1">
                            <span className={`block ${item.urgent ? 'font-semibold text-t1' : 'text-t2'}`}>{item.text}</span>
                            {item.about && <span className="block truncate text-xs text-t3">{item.about}</span>}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-gold-ink group-hover:underline">{item.action}<ArrowRight className="h-4 w-4" aria-hidden /></span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
        </Panel>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Panel title="Contenus">
            <ul className="divide-y divide-line-soft">
              {contents.map((row) => (
                <li key={row.to}>
                  <Link to={row.to} className={`${line} text-t2 hover:text-t1`}>
                    {row.label}
                    <span className="text-right tabular-nums text-t3">
                      <span className="font-semibold text-t1">{row.online ?? '…'}</span> en ligne{Boolean(row.drafts) && `, ${row.drafts} brouillon${row.drafts! > 1 ? 's' : ''}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Ces 7 derniers jours" action={<Link to="/admin/statistiques" className="link text-sm">Statistiques</Link>}>
            {week ? (
              <ul className="divide-y divide-line-soft">
                {([
                  ['Membres actifs', week.activeMembers], ['Nouveaux membres', week.newMembers], ['Articles ouverts', week.articleViews],
                  ['Articles lus jusqu’au bout', week.completedReads], ['Nouveaux abonnés', week.newSubscribers],
                ] as const).map(([label, metric]) => (
                  <li key={label} className={`${line} text-t2`}>{label}<span className="flex items-baseline gap-3"><Verdict metric={metric} /><span className="font-semibold tabular-nums text-t1">{metric.current?.toLocaleString('fr-FR') ?? '—'}</span></span></li>
                ))}
              </ul>
            ) : <p role="status" className="text-sm text-t3">Chargement…</p>}
          </Panel>
        </div>
      </div>
    </AdminSection>
  );
}
