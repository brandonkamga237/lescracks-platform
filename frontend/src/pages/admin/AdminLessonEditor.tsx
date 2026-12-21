import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import LessonHeader from '@/components/admin/course/LessonHeader';
import PasteQuestions from '@/components/admin/course/PasteQuestions';
import RichEditor from '@/components/editor/RichEditor';
import RichText from '@/components/editor/RichText';
import { ArrowLeft } from '@/components/icons';
import VideoPlayer from '@/components/media/VideoPlayer';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { kindLabel } from '@/lib/courseLessons';
import { afterSaves, trackSave } from '@/lib/pendingSave';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { LessonPage } from '@/services/types';

type Tab = 'write' | 'preview';
type SaveState = 'saved' | 'pending' | 'saving' | 'failed';
interface Draft { videoUrl: string; objective: string; body: string }

const TABS: Array<[Tab, string]> = [['write', 'Écrire'], ['preview', 'Aperçu']];
const uploadImage = async (file: File) => (await adminApi.uploadImage(file)).url;
const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
const toDraft = (page: LessonPage): Draft => ({ videoUrl: page.videoUrl ?? '', objective: page.objective, body: page.body });

interface EditorProps {
  courseId: number;
  page: LessonPage;
}

function Editor({ courseId, page }: EditorProps) {
  const lessonId = page.lesson.id;
  const [form, setForm] = useState<Draft>(() => toDraft(page));
  const [tab, setTab] = useState<Tab>('write');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [failure, setFailure] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  // Bumped when the server rewrites the body, so the editor opens on it again.
  const [revision, setRevision] = useState(0);

  // What is on screen, how many times it changed and how far the server has caught up.
  const latest = useRef(form);
  const changes = useRef(0);
  const saved = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());

  function update(patch: Partial<Draft>) {
    latest.current = { ...latest.current, ...patch };
    changes.current += 1;
    setForm(latest.current);
    setSaveState('pending');
  }

  /** Saves one after the other, so an older answer never overwrites a newer state. */
  const save = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const upTo = changes.current;
      if (saved.current === upTo) return;
      setSaveState('saving');
      try {
        await adminApi.saveCourseLessonPage(courseId, lessonId, latest.current);
        saved.current = upTo;
        setFailure(null);
        setSaveState(changes.current === upTo ? 'saved' : 'pending');
      } catch (error) {
        setFailure(messageOf(error));
        setSaveState('failed');
      }
    });
    trackSave(queue.current);
    return queue.current;
  }, [courseId, lessonId]);

  /** What was typed is saved first, so the server adds the questions to the page the writer sees. */
  async function addQuestions(text: string) {
    await save();
    if (saved.current !== changes.current) throw new Error('La leçon n’a pas pu être enregistrée avant l’ajout : corrige l’erreur affichée, puis réessaie.');
    const added = await adminApi.addCourseLessonQuestions(courseId, lessonId, text);
    changes.current += 1;
    saved.current = changes.current;
    latest.current = { ...latest.current, body: added.body };
    setForm(latest.current);
    setRevision((current) => current + 1);
    setSaveState('saved');
  }

  useEffect(() => {
    if (saved.current === changes.current || saveState === 'failed') return;
    const timer = window.setTimeout(() => void save(), 1500);
    return () => window.clearTimeout(timer);
  }, [form, save, saveState]);

  // Leaving for another screen saves at once; closing the tab with unsaved work asks first.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (saved.current !== changes.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void save(); };
  }, [save]);

  const saveLabel = { saved: 'Enregistré', pending: 'Modifications à enregistrer…', saving: 'Enregistrement…', failed: 'Non enregistré' }[saveState];
  const { kind, title } = page.lesson;

  return (
    <section className="space-y-5">
      <Link to={`/admin/cours/${courseId}`} className="inline-flex min-h-9 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Retour au cours</Link>
      <div>
        <h1 className="text-xl font-semibold text-t1">{title}</h1>
        <p role="status" className="mt-1 text-xs text-t4">Leçon {kindLabel(kind).toLowerCase()} · {saveLabel}</p>
      </div>
      {failure && (
        <div role="alert" className="rounded-lg border border-error/40 p-4 text-sm text-t1">
          <p className="whitespace-pre-line">{failure}</p>
          <button type="button" className="btn-secondary mt-3" onClick={() => void save()}>Réessayer</button>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-line-soft">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
            className={cn('min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold', tab === key ? 'border-gold-400 text-t1' : 'border-transparent text-t3 hover:text-t1')}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'write' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" className="btn-secondary" onClick={() => setPasting(true)}>Coller des questions</button>
          </div>
          <LessonHeader kind={kind} videoUrl={form.videoUrl} objective={form.objective} onChange={update} />
          <RichEditor key={revision} lesson label="Page de la leçon" value={form.body} uploadImage={uploadImage} maxLength={100000}
            placeholder="Écris la leçon, ou tape / pour insérer une image, un schéma, une vidéo, une question…" onChange={(body) => update({ body })} />
        </div>
      ) : (
        <article className="mx-auto max-w-[46rem] space-y-5">
          {kind === 'VIDEO' && form.videoUrl.trim() && <VideoPlayer url={form.videoUrl.trim()} title={title} />}
          {kind === 'EXERCISE' && form.objective.trim() && <p className="rounded-lg border border-line px-4 py-3 text-t2"><strong className="text-t1">Objectif : </strong>{form.objective.trim()}</p>}
          {form.body.trim() ? <RichText value={form.body} /> : <p className="text-sm text-t3">La leçon est vide pour le moment.</p>}
        </article>
      )}
      <PasteQuestions open={pasting} onClose={() => setPasting(false)} onAdd={addQuestions} />
    </section>
  );
}

export default function AdminLessonEditor() {
  const params = useParams();
  const courseId = Number(params.id);
  const lessonId = Number(params.lessonId);
  const page = useApi((signal) => afterSaves(() => adminApi.courseLessonPage(courseId, lessonId, signal)), [courseId, lessonId]);

  if (page.error) return <ErrorState title={page.error.message} onRetry={page.reload} />;
  if (!page.data || page.data.lesson.id !== lessonId) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <Editor key={lessonId} courseId={courseId} page={page.data} />;
}
