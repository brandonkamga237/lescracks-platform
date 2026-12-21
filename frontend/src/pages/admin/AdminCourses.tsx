import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AdminAction, AdminRow, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import { Pencil, Plus } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

export default function AdminCourses() {
  const courses = useApi((signal) => adminApi.courses(signal), []);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = courses.data?.content ?? [];

  async function create() {
    setBusy(true);
    setFailure(null);
    try { navigate(`/admin/cours/${(await adminApi.createCourse(title.trim())).id}`); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); setBusy(false); }
  }

  return (
    <AdminSection title="Cours" description="Des leçons à lire, à regarder ou à pratiquer, classées par thème. Un cours apprend et fait s’entraîner : il ne note pas.">
      <form onSubmit={(event) => { event.preventDefault(); if (title.trim() && !busy) void create(); }} className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-line-soft bg-card p-5">
        <label className="min-w-64 flex-1 text-sm text-t2">Titre du nouveau cours
          <input maxLength={160} value={title} placeholder="Ex. Git, les bases" className="input mt-2" onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button type="submit" className="btn-primary" disabled={busy || !title.trim()}><Plus className="h-4 w-4" aria-hidden />Créer</button>
      </form>

      {failure && <p role="alert" className="mb-5 rounded-lg border border-error/40 p-4 text-sm text-t1">{failure}</p>}

      <AdminState loading={courses.loading && !courses.data} error={courses.error} empty={!list.length} emptyMessage="Aucun cours. Donne un titre au premier." onRetry={courses.reload}>
        {list.map((course) => (
          <AdminRow key={course.id}>
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-base font-semibold leading-snug tracking-normal text-t1">{course.title}</h2>
              <p className="mt-1 text-xs text-t3">
                {course.theme ?? 'Sans thème'} · {course.lessons} leçon{course.lessons > 1 ? 's' : ''} · modifié le {dateFormat.format(new Date(course.updatedAt))}
              </p>
            </div>
            <StatusBadge status={course.status} />
            <div className="flex gap-2" role="group" aria-label={`Actions pour ${course.title}`}>
              <AdminAction icon={Pencil} label="Ouvrir" onClick={() => navigate(`/admin/cours/${course.id}`)} />
            </div>
          </AdminRow>
        ))}
      </AdminState>
    </AdminSection>
  );
}
