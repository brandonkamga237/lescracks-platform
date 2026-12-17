import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import BlockSettings from '@/components/admin/exam/BlockSettings';
import PresentationFields from '@/components/admin/exam/PresentationFields';
import RulesFields from '@/components/admin/exam/RulesFields';
import StepList from '@/components/admin/exam/StepList';
import { ArrowLeft } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { moved, totalPoints } from '@/lib/exam';
import { afterSaves, trackSave } from '@/lib/pendingSave';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import type { ExamRequest } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Exam, ExamBlock, ExamStep } from '@/services/types';

type Tab = 'content' | 'presentation' | 'rules';
type SaveState = 'saved' | 'pending' | 'saving' | 'failed';

const TABS: Array<[Tab, string]> = [['content', 'Contenu'], ['presentation', 'Présentation'], ['rules', 'Réglages']];

const toRequest = ({ title, presentation, rules, steps }: Exam): ExamRequest => ({ title, presentation, rules, steps });

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

interface EditorProps {
  exam: Exam;
}

function Editor({ exam }: EditorProps) {
  const [form, setForm] = useState<ExamRequest>(() => toRequest(exam));
  const [meta, setMeta] = useState(exam);
  const [tab, setTab] = useState<Tab>('content');
  const [selected, setSelected] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [publishing, setPublishing] = useState(false);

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

  const stepIndex = form.steps.findIndex((step) => step.blocks.some((block) => block.id === selected));
  const step = stepIndex < 0 ? null : form.steps[stepIndex];
  const blockIndex = step ? step.blocks.findIndex((block) => block.id === selected) : -1;
  const block = step && blockIndex >= 0 ? step.blocks[blockIndex] : null;

  const replaceBlocks = (blocks: ExamBlock[]) => update({ steps: form.steps.map((other, position): ExamStep => (position === stepIndex ? { ...other, blocks } : other)) });

  const saveLabel = { saved: 'Enregistré', pending: 'Modifications à enregistrer…', saving: 'Enregistrement…', failed: 'Non enregistré' }[saveState];
  const published = meta.status === 'PUBLISHED' && saveState === 'saved';

  return (
    <section className="space-y-5">
      <Link to="/admin/examens" className="inline-flex min-h-9 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Tous les examens</Link>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-64 flex-1 text-xs text-t4">Titre de l’examen
          <input maxLength={200} value={form.title} className="input mt-1 text-base font-semibold" onChange={(event) => update({ title: event.target.value })} />
        </label>
        <button type="button" className="btn-primary" disabled={published || publishing || !form.title.trim()} onClick={() => setConfirming(true)}>Publier la version</button>
      </div>
      <p role="status" className="text-xs text-t4">
        {published ? `Version ${meta.versionNumber} publiée. La modifier créera la version ${meta.versionNumber + 1}.`
          : `Brouillon de la version ${meta.status === 'PUBLISHED' ? meta.versionNumber + 1 : meta.versionNumber}${meta.publishedNumber ? ` · la version ${meta.publishedNumber} reste en ligne` : ''}`}
        {' · '}{form.title.trim() ? saveLabel : 'Donne un titre pour enregistrer'} · {totalPoints(form.steps)} points au total
      </p>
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

      {tab === 'content' && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <StepList steps={form.steps} selected={selected} onSelect={setSelected} onChange={(steps) => update({ steps })} />
          <aside aria-label="Réglages du bloc" className="rounded-lg border border-line-soft bg-card p-5 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto">
            {block && step ? (
              <BlockSettings
                key={block.id}
                block={block}
                canMoveUp={blockIndex > 0}
                canMoveDown={blockIndex < step.blocks.length - 1}
                onChange={(next) => replaceBlocks(step.blocks.map((other) => (other.id === next.id ? next : other)))}
                onMove={(offset) => replaceBlocks(moved(step.blocks, blockIndex, offset))}
                onRemove={() => { replaceBlocks(step.blocks.filter((other) => other.id !== block.id)); setSelected(null); }}
              />
            ) : <p className="text-sm text-t3">{form.steps.length ? 'Choisis un bloc pour le régler.' : 'Commence par ajouter une étape.'}</p>}
          </aside>
        </div>
      )}
      {tab === 'presentation' && <PresentationFields value={form.presentation} onChange={(presentation) => update({ presentation })} />}
      {tab === 'rules' && <RulesFields value={form.rules} onChange={(rules) => update({ rules })} />}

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
