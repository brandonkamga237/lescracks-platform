import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { AdminConfirm, StatusBadge } from '@/components/admin/AdminTable';
import CourseFile from '@/components/admin/course/CourseFile';
import CourseSettings from '@/components/admin/course/CourseSettings';
import LessonList from '@/components/admin/course/LessonList';
import { ArrowLeft } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import type { CourseRequest } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { Course, CourseLesson } from '@/services/types';

const toRequest = (course: Course): CourseRequest => ({
  title: course.title, summary: course.summary, prerequisites: course.prerequisites, coverImage: course.coverImage ?? '',
  categoryId: course.categoryId, tagIds: course.tagIds, nextCourseId: course.nextCourseId,
});

const sameRequest = (a: CourseRequest, b: CourseRequest) => JSON.stringify(a) === JSON.stringify(b);

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

interface EditorProps {
  course: Course;
}

function Editor({ course }: EditorProps) {
  const navigate = useNavigate();
  const categories = useApi((signal) => api.categories(signal), []);
  const tags = useApi((signal) => api.tags(signal), []);
  const courses = useApi((signal) => adminApi.courses(signal), []);
  const [saved, setSaved] = useState(() => toRequest(course));
  const [form, setForm] = useState(saved);
  const [meta, setMeta] = useState({ status: course.status, slug: course.slug });
  const [lessons, setLessons] = useState<CourseLesson[]>(course.lessons);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState<'delete' | null>(null);
  const dirty = !sameRequest(form, saved);
  const published = meta.status === 'PUBLISHED';

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try { await work(); } catch (error) { setFailure(messageOf(error)); } finally { setBusy(false); }
  }

  async function store() {
    const updated = await adminApi.saveCourse(course.id, form);
    const request = toRequest(updated);
    setSaved(request);
    setForm(request);
    setMeta({ status: updated.status, slug: updated.slug });
  }

  const save = () => run(async () => { await store(); setNotice('Enregistré.'); });

  const publish = () => run(async () => {
    if (dirty) await store();
    const updated = await adminApi.publishCourse(course.id);
    setMeta({ status: updated.status, slug: updated.slug });
    setNotice('Le cours est publié.');
  });

  const unpublish = () => run(async () => {
    const updated = await adminApi.unpublishCourse(course.id);
    setMeta({ status: updated.status, slug: updated.slug });
    setNotice('Le cours est repassé en brouillon.');
  });

  const remove = () => run(async () => {
    await adminApi.deleteCourse(course.id);
    navigate('/admin/cours');
  });

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/admin/cours" className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Tous les cours</Link>
        <StatusBadge status={meta.status} />
        <div className="ml-auto flex flex-wrap gap-3">
          <Link to={`/admin/cours/${course.id}/statistiques`} className="btn-secondary">Statistiques</Link>
          <button type="button" className="btn-secondary" disabled={busy || !dirty || !form.title.trim()} onClick={() => void save()}>Enregistrer</button>
          {published
            ? <button type="button" className="btn-secondary" disabled={busy} onClick={() => void unpublish()}>Repasser en brouillon</button>
            : <button type="button" className="btn-primary" disabled={busy || !form.title.trim()} onClick={() => void publish()}>Publier</button>}
        </div>
      </div>
      <p role="status" className="text-xs text-t4">
        {dirty ? 'Modifications non enregistrées.' : 'Tout est enregistré.'} · Adresse : /cours/{meta.slug}
      </p>
      {notice && <p role="status" className="text-sm text-gold-ink">{notice}</p>}
      {failure && !confirming && <p role="alert" className="rounded-lg border border-error/40 p-4 text-sm text-t1">{failure}</p>}

      <CourseSettings value={form} categories={categories.data ?? []} tags={tags.data ?? []}
        others={(courses.data?.content ?? []).filter((other) => other.id !== course.id)} disabled={busy}
        onChange={(patch) => { setForm((current) => ({ ...current, ...patch })); setNotice(''); }} onTagCreated={tags.reload} />

      <LessonList courseId={course.id} lessons={lessons} onChange={setLessons} />

      <CourseFile courseId={course.id} slug={meta.slug} onImported={async () => setLessons((await adminApi.course(course.id)).lessons)} />

      <div className="border-t border-line-soft pt-6">
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => { setFailure(null); setConfirming('delete'); }}>Supprimer ce cours</button>
      </div>

      <AdminConfirm
        open={confirming === 'delete'}
        title="Supprimer ce cours ?"
        description={`« ${saved.title} » et toutes ses leçons seront supprimés. Cette action est définitive.`}
        busy={busy}
        error={failure}
        onCancel={() => { setConfirming(null); setFailure(null); }}
        onConfirm={() => void remove()}
      />
    </section>
  );
}

export default function AdminCourseEditor() {
  const id = Number(useParams().id);
  const course = useApi((signal) => adminApi.course(id, signal), [id]);

  if (course.error) return <ErrorState title={course.error.message} onRetry={course.reload} />;
  if (!course.data || course.data.id !== id) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <Editor key={id} course={course.data} />;
}
