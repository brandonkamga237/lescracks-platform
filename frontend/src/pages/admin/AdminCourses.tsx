import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AdminConfirm, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import { courseDeletionText } from '@/components/admin/course/courseActions';
import CreateDialog from '@/components/admin/kit/CreateDialog';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import { Download, ExternalLink, EyeOff, Pencil, Plus, Send, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { ratingText } from '@/lib/courseRating';
import { matches } from '@/lib/matches';
import { afterSaves } from '@/lib/pendingSave';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { CourseRow } from '@/services/types';

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

type Filter = 'all' | 'PUBLISHED' | 'DRAFT';
const LABELS: Array<[Filter, string]> = [['all', 'Tous'], ['PUBLISHED', 'En ligne'], ['DRAFT', 'Brouillons']];
const is = (filter: Filter) => (course: CourseRow) => filter === 'all' || course.status === filter;

export default function AdminCourses() {
  const courses = useApi((signal) => afterSaves(() => adminApi.courses(signal)), []);
  // The list opens without waiting for the figures: they fill their columns when they come.
  const figures = useApi((signal) => adminApi.courseFigures(signal), []);
  const figuresOf = (course: CourseRow) => figures.data?.find((line) => line.courseId === course.id);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [removing, setRemoving] = useState<CourseRow | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const all = courses.data?.content ?? [];
  const shown = all.filter((course) => is(filter)(course) && matches(search, course.title, course.theme ?? ''));

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try { await work(); setNotice(done); setRemoving(null); courses.reload(); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); }
    finally { setBusy(false); }
  }

  const base = (course: CourseRow) => `/admin/cours/${course.id}`;

  return (
    <AdminSection title="Cours" action={<button type="button" className="btn-primary" onClick={() => setParams({ nouveau: '1' })}><Plus className="h-4 w-4" aria-hidden />Nouveau cours</button>}>
      {all.length > 0 && (
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Chercher un cours' }} filter={filter} onFilter={setFilter}
          filters={LABELS.map(([key, label]) => ({ key, label, count: all.filter(is(key)).length }))} />
      )}
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      {failure && !removing && <p role="alert" className="mb-3 whitespace-pre-line text-sm text-error-ink">{failure}</p>}

      <AdminState loading={courses.loading && !courses.data} error={courses.error} empty={shown.length === 0} onRetry={courses.reload}
        emptyMessage={all.length === 0 ? 'Aucun cours pour le moment.' : 'Aucun cours ne correspond.'}>
        <RecordTable label="Cours" nameHeader="Cours" rows={shown} rowKey={(course) => course.id} name={(course) => course.title} open={base}
          state={(course) => <StatusBadge status={course.status} />}
          brief={(course) => { const line = figuresOf(course); return line && <span className="text-xs text-t3">{line.readers} personne{line.readers > 1 ? 's' : ''}{line.rating.average !== null && `, note ${ratingText(line.rating)}`}</span>; }}
          columns={[
            { header: 'Thème', from: 'lg', cell: (course) => course.theme ?? <span className="text-t4">Aucun</span> },
            { header: 'Leçons', numeric: true, cell: (course) => course.lessons },
            { header: 'Personnes', numeric: true, cell: (course) => (figures.data ? figuresOf(course)?.readers ?? 0 : '—') },
            { header: 'Note', from: 'lg', cell: (course) => { const rating = figuresOf(course)?.rating; return rating && rating.average !== null ? ratingText(rating) : <span className="text-t4">Aucune</span>; } },
            { header: 'Modifié', from: 'lg', cell: (course) => day.format(new Date(course.updatedAt)) },
          ]}
          menu={(course) => [
            { label: 'Modifier', icon: Pencil, onSelect: () => navigate(base(course)) },
            ...(course.status === 'PUBLISHED' ? [
              { label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`/cours/${course.slug}`, '_blank', 'noopener') },
              { label: 'Mettre hors ligne', icon: EyeOff, disabled: busy, onSelect: () => void run(() => adminApi.unpublishCourse(course.id), `« ${course.title} » est hors ligne.`) },
            ] : [{ label: 'Publier', icon: Send, disabled: busy, onSelect: () => void run(() => adminApi.publishCourse(course.id), `« ${course.title} » est en ligne.`) }]),
            { label: 'Télécharger une copie', icon: Download, disabled: busy, onSelect: () => void run(() => adminApi.exportCourse(course.id, `${course.slug}.md`), 'La copie est téléchargée.') },
            { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => { setFailure(null); setRemoving(course); } },
          ]} />
      </AdminState>

      <CreateDialog open={params.has('nouveau')} title="Nouveau cours" description="Il commence en brouillon : personne ne le voit avant que tu le publies." placeholder="Ex. Git, les bases" maxLength={160}
        onClose={() => setParams({})} onCreate={async (title) => { const created = await adminApi.createCourse(title); navigate(`/admin/cours/${created.id}/lecons`); }} />
      <AdminConfirm open={removing !== null} title="Supprimer ce cours ?" busy={busy} error={failure} typed={removing?.status === 'PUBLISHED' ? removing.title : undefined}
        description={removing ? courseDeletionText(removing.title, removing.lessons) : ''}
        onCancel={() => { setRemoving(null); setFailure(null); }}
        onConfirm={() => { if (removing) void run(() => adminApi.deleteCourse(removing.id), `« ${removing.title} » est supprimé.`); }} />
    </AdminSection>
  );
}
