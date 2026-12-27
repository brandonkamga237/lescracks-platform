import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { AdminConfirm, StatusBadge } from '@/components/admin/AdminTable';
import PasteQuestions from '@/components/admin/course/PasteQuestions';
import CreateDialog from '@/components/admin/kit/CreateDialog';
import Workspace, { TitleField } from '@/components/admin/kit/Workspace';
import RichEditor from '@/components/editor/RichEditor';
import RichText from '@/components/editor/RichText';
import { levelHeadings } from '@/lib/lessonSections';
import { ChevronLeft, ChevronRight, ExternalLink, FileCheck2, Plus, Trash2 } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { SAVE_LABEL, useAutosave } from '@/hooks/useAutosave';
import { afterSaves } from '@/lib/pendingSave';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Course, LessonPage } from '@/services/types';

interface Draft { title: string; objective: string; body: string }

const TABS = [{ path: '', label: 'Écrire' }, { path: 'apercu', label: 'Aperçu' }];
const uploadImage = async (file: File) => (await adminApi.uploadImage(file)).url;

interface OpenLessonProps {
  course: Course;
  page: LessonPage;
  view: string;
  /** The list of lessons changed: a title, an addition, a removal. */
  onLessons: () => void;
}

function OpenLesson({ course, page, view, onLessons }: OpenLessonProps) {
  const navigate = useNavigate();
  const { lesson } = page;
  const [pasting, setPasting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // Bumped when the server rewrites the body, so the editor opens on it again.
  const [revision, setRevision] = useState(0);
  const savedTitle = useRef(lesson.title);
  const work = useAutosave<Draft>({ title: lesson.title, objective: page.objective, body: page.body }, async ({ title, objective, body }) => {
    if (title.trim() !== savedTitle.current) {
      await adminApi.updateCourseLesson(course.id, lesson.id, { title: title.trim() });
      savedTitle.current = title.trim();
      onLessons();
    }
    await adminApi.saveCourseLessonPage(course.id, lesson.id, { objective, body });
  }, (value) => value.title.trim() !== '');
  const form = work.value;

  const lessons = `/admin/cours/${course.id}/lecons`;
  const index = course.lessons.findIndex((other) => other.id === lesson.id);
  const previous = course.lessons[index - 1];
  const next = index >= 0 ? course.lessons[index + 1] : undefined;

  /** What was typed is saved first, so the server adds the questions to the page the writer sees. */
  async function addQuestions(text: string) {
    if (!await work.save()) throw new Error('La leçon n’a pas pu être enregistrée avant l’ajout. Corrige l’erreur affichée, puis réessaie.');
    const added = await adminApi.addCourseLessonQuestions(course.id, lesson.id, text);
    work.accept({ body: added.body });
    setRevision((current) => current + 1);
  }

  async function remove() {
    setBusy(true);
    setFailure(null);
    try {
      await work.save();
      await adminApi.removeCourseLesson(course.id, lesson.id);
      onLessons();
      navigate(lessons, { replace: true });
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La suppression a échoué. Réessaie.');
      setBusy(false);
    }
  }

  return (
    <Workspace back={{ to: lessons, label: `Leçons de « ${course.title} »` }} base={`${lessons}/${lesson.id}`} tabs={TABS} current={view} menuLabel={form.title || 'Leçon'}
      title={<TitleField label="Titre de la leçon" maxLength={160} value={form.title} onChange={(title) => work.update({ title })} />}
      state={<StatusBadge status={course.status} />} saving={form.title.trim() ? SAVE_LABEL[work.state] : 'Donne un titre pour enregistrer'}
      actions={<button type="button" className="btn-secondary" onClick={() => setPasting(true)}>Coller des questions</button>}
      menu={[
        { label: 'Leçon précédente', icon: ChevronLeft, disabled: !previous, onSelect: () => { if (previous) navigate(`${lessons}/${previous.id}`); } },
        { label: 'Leçon suivante', icon: ChevronRight, disabled: !next, onSelect: () => { if (next) navigate(`${lessons}/${next.id}`); } },
        { label: 'Coller des questions', icon: FileCheck2, onSelect: () => setPasting(true) },
        ...(course.status === 'PUBLISHED' ? [{ label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`/cours/${course.slug}/${lesson.slug}`, '_blank', 'noopener') }] : []),
        { label: 'Supprimer la leçon', icon: Trash2, danger: true, onSelect: () => { setFailure(null); setRemoving(true); } },
      ]}>
      {work.failure && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error/40 bg-error/10 p-4 text-sm text-t1">
          <p className="min-w-0 flex-1 basis-72 whitespace-pre-line">{work.failure}</p>
          <button type="button" className="btn-secondary" onClick={() => void work.save()}>Réessayer</button>
        </div>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Leçons du cours" className="hidden xl:sticky xl:top-32 xl:block">
          <ol className="max-h-[calc(100dvh-13rem)] overflow-y-auto rounded-lg border border-line-soft bg-card">
            {course.lessons.map((other, position) => (
              <li key={other.id} className="border-b border-line-soft last:border-0">
                <Link to={`${lessons}/${other.id}`} aria-current={other.id === lesson.id ? 'page' : undefined}
                  className={cn('flex gap-3 px-3 py-2.5 text-sm transition-colors', other.id === lesson.id ? 'bg-noir-700 font-semibold text-t1' : 'text-t2 hover:bg-noir-800')}>
                  <span className="w-5 shrink-0 tabular-nums text-t4">{position + 1}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{other.id === lesson.id ? form.title || other.title : other.title}</span>
                </Link>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => setAdding(true)} className="mt-2 inline-flex min-h-10 items-center gap-2 rounded px-2 text-sm font-medium text-gold-ink hover:underline"><Plus className="h-4 w-4" aria-hidden />Nouvelle leçon</button>
        </nav>

        {view === '' ? (
          <div className="min-w-0 space-y-4">
            <label className="block text-sm text-t2">Ce que la leçon apporte
              <textarea value={form.objective} maxLength={600} rows={2} placeholder="Une ou deux phrases pour l’ouvrir. Facultatif." className="input mt-2" onChange={(event) => work.update({ objective: event.target.value })} />
            </label>
            <RichEditor key={revision} lesson label="Page de la leçon" value={form.body} uploadImage={uploadImage} maxLength={100000}
              placeholder="Écris la leçon, ou tape / pour insérer une image, un schéma, une vidéo, une question…" onChange={(body) => work.update({ body })} />
          </div>
        ) : (
          <article className="mx-auto w-full min-w-0 max-w-[46rem] space-y-5">
            {form.objective.trim() && <p className="text-lg leading-relaxed text-t2">{form.objective.trim()}</p>}
            {form.body.trim() ? <RichText value={levelHeadings(form.body)} className="lesson-text" /> : <p className="text-sm text-t3">La leçon est vide pour le moment.</p>}
          </article>
        )}
      </div>

      <PasteQuestions open={pasting} onClose={() => setPasting(false)} onAdd={addQuestions} />
      <CreateDialog open={adding} title="Nouvelle leçon" description="Elle s’ajoute à la fin du cours et s’ouvre pour que tu l’écrives." placeholder="Ex. Mettre son travail de côté" maxLength={160}
        onClose={() => setAdding(false)} onCreate={async (title) => { const added = await adminApi.addCourseLesson(course.id, { title }); onLessons(); navigate(`${lessons}/${added.id}`); }} />
      <AdminConfirm open={removing} title="Supprimer cette leçon ?" busy={busy} error={failure} description={`« ${form.title || 'Sans titre'} » part avec son texte et ses questions. C’est définitif.`}
        onCancel={() => setRemoving(false)} onConfirm={() => void remove()} />
    </Workspace>
  );
}

export default function AdminLessonEditor() {
  const params = useParams();
  const courseId = Number(params.id);
  const lessonId = Number(params.lessonId);
  const view = params.view === 'apercu' ? 'apercu' : '';
  const course = useApi((signal) => adminApi.course(courseId, signal), [courseId]);
  const page = useApi((signal) => afterSaves(() => adminApi.courseLessonPage(courseId, lessonId, signal)), [courseId, lessonId]);
  const error = course.error ?? page.error;

  if (error) return <ErrorState title={error.message} onRetry={() => { course.reload(); page.reload(); }} />;
  if (!course.data || !page.data || page.data.lesson.id !== lessonId) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <OpenLesson key={lessonId} course={course.data} page={page.data} view={view} onLessons={course.reload} />;
}
