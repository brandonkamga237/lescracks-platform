import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import ClassificationFields from '@/components/admin/exam/ClassificationFields';
import AttemptsPanel from '@/components/admin/exam/AttemptsPanel';
import RegistrationsPanel from '@/components/admin/exam/RegistrationsPanel';
import ExamDocument from '@/components/admin/exam/ExamDocument';
import PresentationFields from '@/components/admin/exam/PresentationFields';
import RulesFields from '@/components/admin/exam/RulesFields';
import VariantsPanel from '@/components/admin/exam/VariantsPanel';
import { ArrowLeft } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { totalPoints } from '@/lib/exam';
import { examImageSrc } from '@/lib/examImages';
import { afterSaves, trackSave } from '@/lib/pendingSave';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import type { ExamRequest } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Exam } from '@/services/types';

type Tab = 'content' | 'presentation' | 'rules' | 'variants' | 'registrations' | 'attempts';
type SaveState = 'saved' | 'pending' | 'saving' | 'failed';

const TABS: Array<[Tab, string]> = [['content', 'Contenu'], ['presentation', 'Présentation'], ['rules', 'Réglages'], ['variants', 'Variantes'], ['registrations', 'Inscriptions'], ['attempts', 'Copies']];

const toRequest = ({ title, presentation, rules, steps }: Exam): ExamRequest => ({ title, presentation, rules, steps });

const uploadImage = async (file: File) => examImageSrc((await adminApi.uploadExamImage(file)).key);

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

interface EditorProps {
  exam: Exam;
}

function Editor({ exam }: EditorProps) {
  const [form, setForm] = useState<ExamRequest>(() => toRequest(exam));
  const [meta, setMeta] = useState(exam);
  const [tab, setTab] = useState<Tab>('content');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [retiring, setRetiring] = useState(false);

  // What is on screen, how many times it changed and how far the server has caught up.
  const latest = useRef(form);
  const changes = useRef(0);
  const saved = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());

  function update(patch: Partial<ExamRequest>) {
    latest.current = { ...latest.current, ...patch };
    changes.current += 1;
    setForm(latest.current);
    setSaveState('pending');
    setNotice('');
  }

  /** Saves one after the other, so an older answer never overwrites a newer state. */
  const save = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const upTo = changes.current;
      if (saved.current === upTo || !latest.current.title.trim()) return;
      setSaveState('saving');
      try {
        const answer = await adminApi.saveExam(exam.id, latest.current);
        saved.current = upTo;
        setMeta(answer);
        setFailure(null);
        setSaveState(changes.current === upTo ? 'saved' : 'pending');
      } catch (error) {
        setFailure(messageOf(error));
        setSaveState('failed');
      }
    });
    trackSave(queue.current);
    return queue.current;
  }, [exam.id]);

  useEffect(() => {
    if (saved.current === changes.current) return;
    const timer = window.setTimeout(() => void save(), 1200);
    return () => window.clearTimeout(timer);
  }, [form, save]);

  // Leaving for another screen saves at once; closing the tab with unsaved work asks first.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (saved.current !== changes.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void save(); };
  }, [save]);

  async function publish() {
    setPublishing(true);
    setNotice('');
    await save();
    if (saved.current === changes.current) {
      try {
        const published = await adminApi.publishExam(exam.id);
        setMeta(published);
        setFailure(null);
        setNotice(`Version ${published.versionNumber} publiée.`);
      } catch (error) {
        setFailure(messageOf(error));
      }
    }
    setPublishing(false);
    setConfirming(false);
  }

  async function moveOnline(online: boolean) {
    setPublishing(true);
    setNotice('');
    setFailure(null);
    try {
      const { retired } = await (online ? adminApi.reopenExam(exam.id) : adminApi.retireExam(exam.id));
      setMeta((current) => ({ ...current, retired }));
      setNotice(retired ? '' : 'Examen de nouveau en ligne.');
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPublishing(false);
      setRetiring(false);
    }
  }

  const saveLabel = { saved: 'Enregistré', pending: 'Modifications à enregistrer…', saving: 'Enregistrement…', failed: 'Non enregistré' }[saveState];
  const published = meta.status === 'PUBLISHED' && saveState === 'saved';

  return (
    <section className="space-y-5">
      <Link to="/admin/examens" className="inline-flex min-h-9 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Tous les examens</Link>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-64 flex-1 text-xs text-t4">Titre de l’examen
          <input maxLength={200} value={form.title} className="input mt-1 text-base font-semibold" onChange={(event) => update({ title: event.target.value })} />
        </label>
        <Link to={`/admin/examens/${exam.id}/apercu`} className="btn-secondary">Aperçu candidat</Link>
        {meta.publishedNumber !== null && (
          <button type="button" className="btn-secondary" disabled={publishing} onClick={() => { if (meta.retired) void moveOnline(true); else setRetiring(true); }}>
            {meta.retired ? 'Remettre en ligne' : 'Mettre hors ligne'}
          </button>
        )}
        <button type="button" className="btn-primary" disabled={published || publishing || !form.title.trim()} onClick={() => setConfirming(true)}>Publier la version</button>
      </div>
      <p role="status" className="text-xs text-t4">
        {published ? `Version ${meta.versionNumber} publiée. La modifier créera la version ${meta.versionNumber + 1}.`
          : `Brouillon de la version ${meta.status === 'PUBLISHED' ? meta.versionNumber + 1 : meta.versionNumber}${meta.publishedNumber ? ` · la version ${meta.publishedNumber} ${meta.retired ? 'est hors ligne' : 'reste en ligne'}` : ''}`}
        {' · '}{form.title.trim() ? saveLabel : 'Donne un titre pour enregistrer'} · {totalPoints(form.steps)} points au total
      </p>
      {meta.retired && <p className="text-sm text-gold-ink">Hors ligne : l’examen n’apparaît plus sur le site, et personne ne peut le commencer.</p>}
      {notice && <p role="status" className="text-sm text-gold-ink">{notice}</p>}
      {failure && !confirming && (
        <div role="alert" className="rounded-lg border border-error/40 p-4 text-sm text-t1">
          <p className="whitespace-pre-line">{failure}</p>
          {saveState === 'failed' && <button type="button" className="btn-secondary mt-3" onClick={() => void save()}>Réessayer</button>}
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

      {tab === 'content' && <ExamDocument steps={form.steps} onChange={(steps) => update({ steps })} uploadImage={uploadImage} />}
      {tab === 'presentation' && (
        <div className="max-w-3xl space-y-5">
          <ClassificationFields examId={meta.id} categoryId={meta.categoryId} tagIds={meta.tagIds}
            onSaved={(filed) => setMeta((current) => ({ ...current, categoryId: filed.categoryId, tagIds: filed.tagIds }))} />
          <PresentationFields value={form.presentation} onChange={(presentation) => update({ presentation })} uploadImage={uploadImage} />
        </div>
      )}
      {tab === 'rules' && <RulesFields value={form.rules} onChange={(rules) => update({ rules })} />}
      {tab === 'variants' && <VariantsPanel examId={meta.id} />}
      {tab === 'registrations' && <RegistrationsPanel examId={meta.id} />}
      {tab === 'attempts' && <AttemptsPanel examId={meta.id} />}

      <AdminConfirm
        open={confirming}
        title="Publier cette version ?"
        description="Une version publiée ne se modifie plus : la prochaine modification en créera une nouvelle."
        label="Publier"
        busy={publishing}
        error={null}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void publish()}
      />
      <AdminConfirm
        open={retiring}
        title="Mettre cet examen hors ligne ?"
        description="Il disparaît du site et personne ne peut plus s’y inscrire ni le commencer. Les épreuves en cours se terminent, les copies se corrigent et les certificats déjà obtenus restent valables. Tu peux le remettre en ligne quand tu veux."
        label="Mettre hors ligne"
        cancelLabel="Le laisser en ligne"
        busy={publishing}
        error={null}
        onCancel={() => setRetiring(false)}
        onConfirm={() => void moveOnline(false)}
      />
    </section>
  );
}

export default function AdminExamEditor() {
  const id = Number(useParams().id);
  const exam = useApi((signal) => afterSaves(() => adminApi.exam(id, signal)), [id]);

  if (exam.error) return <ErrorState title={exam.error.message} onRetry={exam.reload} />;
  if (!exam.data || exam.data.id !== id) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <Editor key={id} exam={exam.data} />;
}
