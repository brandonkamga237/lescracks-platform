import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { AdminConfirm, StatusBadge } from '@/components/admin/AdminTable';
import CourseAudience from '@/components/admin/course/CourseAudience';
import { courseDeletionText } from '@/components/admin/course/courseActions';
import CourseOverview from '@/components/admin/course/CourseOverview';
import CourseReading from '@/components/admin/course/CourseReading';
import CourseSettings from '@/components/admin/course/CourseSettings';
import FeedbackList from '@/components/admin/course/FeedbackList';
import LessonList from '@/components/admin/course/LessonList';
import Workspace, { TitleField } from '@/components/admin/kit/Workspace';
import { Download, ExternalLink, EyeOff, Trash2 } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { SAVE_LABEL, useAutosave } from '@/hooks/useAutosave';
import { afterSaves } from '@/lib/pendingSave';
import { adminApi } from '@/services/adminApi';
import type { CourseRequest } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { Course, CourseLesson } from '@/services/types';

const TABS = [{ path: '', label: 'Vue d’ensemble' }, { path: 'lecons', label: 'Leçons' }, { path: 'presentation', label: 'Présentation' }, { path: 'suivi', label: 'Suivi', divided: true }];

const toRequest = (course: Course): CourseRequest => ({
  title: course.title, summary: course.summary, prerequisites: course.prerequisites, coverImage: course.coverImage ?? '',
  categoryId: course.categoryId, tagIds: course.tagIds, nextCourseId: course.nextCourseId,
});

function OpenCourse({ course, section }: { course: Course; section: string }) {
  const navigate = useNavigate();
  const categories = useApi((signal) => api.categories(signal), []);
  const tags = useApi((signal) => api.tags(signal), []);
  const courses = useApi((signal) => adminApi.courses(signal), []);
  const statistics = useApi((signal) => adminApi.courseStatistics(course.id, signal), [course.id]);
  const [meta, setMeta] = useState({ status: course.status, slug: course.slug });
  const [lessons, setLessons] = useState<CourseLesson[]>(course.lessons);
  const [decision, setDecision] = useState<'unpublish' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const keep = ({ status, slug }: Course) => setMeta({ status, slug });
  const work = useAutosave<CourseRequest>(toRequest(course), async (value) => keep(await adminApi.saveCourse(course.id, value)), (value) => value.title.trim() !== '');
  const form = work.value;
  const base = `/admin/cours/${course.id}`;
  const online = meta.status === 'PUBLISHED';

  const checks = [
    { label: 'Leçons', done: lessons.length > 0, to: `${base}/lecons`, detail: lessons.length > 0 ? `${lessons.length} leçon${lessons.length > 1 ? 's' : ''}` : 'Il en faut au moins une' },
    { label: 'Résumé', done: form.summary.trim() !== '', to: `${base}/presentation` },
    { label: 'Thème', done: form.categoryId !== null, to: `${base}/presentation`, detail: categories.data?.find((category) => category.id === form.categoryId)?.name },
  ];
  const missing = checks.filter((check) => !check.done);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try {
      await action();
      setDecision(null);
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  function publish() {
    if (missing.length > 0) {
      setNotice('');
      setFailure(`Avant de publier, il reste : ${missing.map((check) => check.label.toLocaleLowerCase('fr')).join(', ')}.`);
      navigate(base);
      return;
    }
    void run(async () => {
      if (!await work.save()) return;
      keep(await adminApi.publishCourse(course.id));
      setNotice('Le cours est en ligne.');
    });
  }
  const unpublish = () => run(async () => { keep(await adminApi.unpublishCourse(course.id)); setNotice('Le cours est hors ligne.'); });
  const exportCopy = () => run(async () => { await adminApi.exportCourse(course.id, `${meta.slug}.md`); setNotice('La copie est téléchargée.'); });
  const remove = () => run(async () => {
    await work.save();
    await adminApi.deleteCourse(course.id);
    navigate('/admin/cours', { replace: true });
  });
  const ask = (next: 'unpublish' | 'delete') => { setFailure(null); setNotice(''); setDecision(next); };

  return (
    <Workspace back={{ to: '/admin/cours', label: 'Tous les cours' }} base={base} tabs={TABS} current={section} menuLabel={form.title || 'Cours'}
      title={<TitleField label="Titre du cours" maxLength={160} value={form.title} onChange={(title) => work.update({ title })} />}
      state={<StatusBadge status={meta.status} />} saving={form.title.trim() ? SAVE_LABEL[work.state] : 'Donne un titre pour enregistrer'}
      actions={online
        ? <Link to={`/cours/${meta.slug}`} target="_blank" className="btn-secondary">Voir sur le site</Link>
        : <button type="button" className="btn-primary" disabled={busy || !form.title.trim()} onClick={publish}>Publier</button>}
      menu={[
        ...(online ? [
          { label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`/cours/${meta.slug}`, '_blank', 'noopener') },
          { label: 'Mettre hors ligne', icon: EyeOff, onSelect: () => ask('unpublish') },
        ] : []),
        { label: 'Télécharger une copie', icon: Download, onSelect: () => void exportCopy() },
        { label: 'Supprimer le cours', icon: Trash2, danger: true, onSelect: () => ask('delete') },
      ]}>
      {notice && <p role="status" className="mb-4 text-sm text-success-ink">{notice}</p>}
      {(work.failure || (failure && !decision)) && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error/40 bg-error/10 p-4 text-sm text-t1">
          <p className="min-w-0 flex-1 basis-72 whitespace-pre-line">{work.failure ?? failure}</p>
          {work.failure && <button type="button" className="btn-secondary" onClick={() => void work.save()}>Réessayer</button>}
        </div>
      )}

      {section === '' && (
        <CourseOverview base={base} checks={checks} online={online} statistics={statistics.data} busy={busy}
          onUnpublish={() => ask('unpublish')} onExport={() => void exportCopy()} onDelete={() => ask('delete')} />
      )}
      {section === 'lecons' && <LessonList courseId={course.id} lessons={lessons} onChange={setLessons} onImported={async () => setLessons((await adminApi.course(course.id)).lessons)} />}
      {section === 'presentation' && (
        <CourseSettings value={form} categories={categories.data ?? []} tags={tags.data ?? []} others={(courses.data?.content ?? []).filter((other) => other.id !== course.id)}
          onChange={work.update} onTagCreated={tags.reload} />
      )}
      {section === 'suivi' && (
        <div className="space-y-10">
          <CourseAudience courseId={course.id} />
          <section>
            <h2 className="mb-3 text-base font-semibold text-t1">Avis des membres</h2>
            <FeedbackList courseId={course.id} />
          </section>
          <CourseReading base={base} statistics={statistics.data} error={statistics.error} onRetry={statistics.reload} />
        </div>
      )}

      <AdminConfirm open={decision === 'unpublish'} busy={busy} error={failure} title="Mettre ce cours hors ligne ?" label="Mettre hors ligne"
        description="Il disparaît du site. Les leçons et la progression des membres sont gardées, et tu peux le publier de nouveau quand tu veux."
        onCancel={() => setDecision(null)} onConfirm={() => void unpublish()} />
      <AdminConfirm open={decision === 'delete'} busy={busy} error={failure} title="Supprimer ce cours ?"
        description={courseDeletionText(form.title, lessons.length)} typed={online ? form.title : undefined}
        onCancel={() => setDecision(null)} onConfirm={() => void remove()} />
    </Workspace>
  );
}

/** Everything about one course, from its lessons to how they are read. */
export default function AdminCourseWorkspace() {
  const { id: param, section = '' } = useParams();
  const id = Number(param);
  const course = useApi((signal) => afterSaves(() => adminApi.course(id, signal)), [id]);

  if (!TABS.some((tab) => tab.path === section)) return <Navigate to={`/admin/cours/${param}${section === 'statistiques' ? '/suivi' : ''}`} replace />;
  if (course.error) return <ErrorState title={course.error.message} onRetry={course.reload} />;
  if (!course.data || course.data.id !== id) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <OpenCourse key={id} course={course.data} section={section} />;
}
