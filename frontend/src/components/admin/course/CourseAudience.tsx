import { AdminState } from '@/components/admin/AdminTable';
import { Kpi, Panel, TrendChart, fmt } from '@/components/admin/viz';
import { StarRow } from '@/components/course/Stars';
import { useApi } from '@/hooks/useApi';
import { fillDays, formatStars } from '@/lib/courseRating';
import { adminApi } from '@/services/adminApi';

/** Who opened the course, how far they went, and how many stars they gave. */
export default function CourseAudience({ courseId }: { courseId: number }) {
  const request = useApi((signal) => adminApi.courseReception(courseId, signal), [courseId]);
  const data = request.data;
  const most = Math.max(1, ...(data?.stars ?? []));

  return (
    <AdminState loading={request.loading && !data} error={request.error} empty={!data} emptyMessage="Aucun chiffre pour le moment." onRetry={request.reload}>
      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi label="Personnes" value={fmt(data.readers)} hint={`ont ouvert une leçon, dont ${fmt(data.members)} membre${data.members > 1 ? 's' : ''}`} />
            <Kpi label="Ont commencé" value={fmt(data.started)} hint="ont répondu à une question ou terminé une leçon" />
            <Kpi label="Ont tout terminé" value={fmt(data.finished)} hint={data.started > 0 ? `${Math.round((data.finished / data.started) * 100)} % de ceux qui ont commencé` : 'toutes les leçons du cours'} />
            <Kpi label="Note" value={data.rating.average === null ? 'Aucune' : `${formatStars(data.rating.average)} sur 5`} hint={data.rating.average === null ? 'le site affiche cinq étoiles et « Nouveau »' : `${data.rating.count} avis`} />
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Panel title="Nouveaux lecteurs" subtitle="Les 30 derniers jours. Chacun compte une fois, le jour de sa première leçon.">
              <TrendChart className="h-44 sm:h-56" data={fillDays(data.newcomers, new Date())} series={[{ key: 'people', name: 'Personnes' }]} />
            </Panel>
            <Panel title="Étoiles">
              <ul className="space-y-3">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = data.stars[stars - 1] ?? 0;
                  return (
                    <li key={stars} className="flex items-center gap-3 text-sm">
                      <StarRow value={stars} /><span className="sr-only">{stars} étoile{stars > 1 ? 's' : ''}</span>
                      <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-noir-700"><span className="block h-full rounded-full bg-gold-400" style={{ width: `${(count / most) * 100}%` }} /></span>
                      <span className="w-6 text-right tabular-nums text-t2">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    </AdminState>
  );
}
