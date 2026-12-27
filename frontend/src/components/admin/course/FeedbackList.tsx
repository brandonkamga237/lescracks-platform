import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminPagination, AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import { StarRow } from '@/components/course/Stars';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';

const when = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

type Filter = 'commented' | 'all' | '5' | '4' | '3' | '2' | '1';
const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'all', label: 'Tous' }, { key: 'commented', label: 'Avec un message' },
  { key: '5', label: '5 étoiles' }, { key: '4', label: '4' }, { key: '3', label: '3' }, { key: '2', label: '2' }, { key: '1', label: '1' },
];

/** What members say of the courses, or of one of them, the latest first. */
export default function FeedbackList({ courseId }: { courseId?: number }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(0);
  const list = useApi((signal) => adminApi.courseFeedback({
    courseId, page, commented: filter === 'commented', stars: filter === 'all' || filter === 'commented' ? undefined : Number(filter),
  }, signal), [courseId, filter, page]);
  const lines = list.data?.content ?? [];

  return (
    <>
      <ListToolbar filter={filter} onFilter={(key) => { setFilter(key); setPage(0); }} filters={FILTERS} />
      <AdminState loading={list.loading && !list.data} error={list.error} empty={lines.length === 0} onRetry={list.reload}
        emptyMessage={filter === 'all' ? 'Aucun avis pour le moment.' : 'Aucun avis ne correspond.'}>
        <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {lines.map((line) => (
            <li key={`${line.courseId}-${line.memberId}`} className="p-4">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <StarRow value={line.stars} /><span className="sr-only">{line.stars} sur 5</span>
                <span className="font-medium text-t1 [overflow-wrap:anywhere]">{line.memberName || line.memberEmail || 'Membre supprimé'}</span>
                <span className="text-xs text-t4">{when.format(new Date(line.ratedAt))}</span>
              </p>
              {line.comment && <p className="mt-2 whitespace-pre-line text-sm text-t2 [overflow-wrap:anywhere]">{line.comment}</p>}
              {courseId === undefined && <p className="mt-2 text-xs text-t4"><Link to={`/admin/cours/${line.courseId}/suivi`} className="hover:text-t1 hover:underline">{line.courseTitle}</Link></p>}
            </li>
          ))}
        </ul>
        {list.data && list.data.totalPages > 1 && <AdminPagination page={page} totalPages={list.data.totalPages} totalElements={list.data.totalElements} busy={list.loading} onChange={setPage} />}
      </AdminState>
    </>
  );
}
