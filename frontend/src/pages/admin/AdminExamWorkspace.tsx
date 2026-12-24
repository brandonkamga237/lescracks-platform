import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import AttemptReview from '@/components/admin/exam/AttemptReview';
import AttemptsList from '@/components/admin/exam/AttemptsList';
import ClassificationFields from '@/components/admin/exam/ClassificationFields';
import { deletionText, hasCandidates } from '@/components/admin/exam/examActions';
import ExamOverview from '@/components/admin/exam/ExamOverview';
import ExamQuestions from '@/components/admin/exam/ExamQuestions';
import PresentationFields from '@/components/admin/exam/PresentationFields';
import RegistrationsPanel from '@/components/admin/exam/RegistrationsPanel';
import RulesFields from '@/components/admin/exam/RulesFields';
import VariantsPanel from '@/components/admin/exam/VariantsPanel';
import StateDot from '@/components/admin/kit/StateDot';
import Workspace, { TitleField } from '@/components/admin/kit/Workspace';
import type { WorkspaceTab } from '@/components/admin/kit/Workspace';
import { Panel } from '@/components/admin/viz';
import { Eye, EyeOff, ExternalLink, Send, Trash2 } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { SAVE_LABEL, useAutosave } from '@/hooks/useAutosave';
import { totalPoints } from '@/lib/exam';
import { durationText, needsVariants, presentationProblem, questionsProblem, rulesProblem } from '@/lib/examChecks';
import { examImageSrc } from '@/lib/examImages';
import { afterSaves } from '@/lib/pendingSave';
import { adminApi } from '@/services/adminApi';
import type { ExamRequest } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Exam, ExamActivity } from '@/services/types';

const SECTIONS = ['', 'questions', 'presentation', 'regles', 'variantes', 'candidats', 'copies'];

const toRequest = ({ title, presentation, rules, steps }: Exam): ExamRequest => ({ title, presentation, rules, steps });
const uploadImage = async (file: File) => examImageSrc((await adminApi.uploadExamImage(file)).key);

type Decision = 'publish' | 'retire' | 'delete';

interface OpenExamProps {
  exam: Exam;
  activity: ExamActivity | undefined;
  section: string;
  item: string | undefined;
  onActivity: () => void;
}

function OpenExam({ exam, activity, section, item, onActivity }: OpenExamProps) {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(exam);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const work = useAutosave<ExamRequest>(toRequest(exam), async (value) => setMeta(await adminApi.saveExam(exam.id, value)), (value) => value.title.trim() !== '');
  const form = work.value;
  const base = `/admin/examens/${exam.id}`;

  const published = meta.publishedNumber !== null;
  const online = published && !meta.retired;
  // A published version with nothing written since: there is nothing to publish.
  const upToDate = meta.status === 'PUBLISHED' && work.state === 'saved';

  const checks = useMemo(() => {
    const questions = questionsProblem(form.steps);
    const presentation = presentationProblem(form.presentation);
    const rules = rulesProblem(form.rules);
    const variants = needsVariants(form.steps) ? (activity && activity.variants === 0 ? 'Une par candidat' : null) : null;
    return [
      { label: 'Questions', done: !questions, to: `${base}/questions`, detail: questions ?? `${form.steps.length} étape${form.steps.length > 1 ? 's' : ''}, ${totalPoints(form.steps)} points` },
      { label: 'Présentation', done: !presentation, to: `${base}/presentation`, detail: presentation ?? undefined },
      { label: 'Règles', done: !rules, to: `${base}/regles`, detail: rules ?? `${durationText(form.rules.durationMinutes)}, réussite à ${form.rules.passPercent} %` },
      ...(needsVariants(form.steps) ? [{ label: 'Variantes', done: !variants, to: `${base}/variantes`, detail: variants ?? (activity ? `${activity.variants} prête${activity.variants > 1 ? 's' : ''}` : undefined) }] : []),
      { label: 'Thème', done: meta.categoryId !== null, to: `${base}/presentation`, detail: meta.categoryId === null ? 'Pour le retrouver dans la liste' : undefined },
    ];
  }, [activity, base, form, meta.categoryId]);
  // The theme helps visitors, it never blocks; the server has the last word on the rest.
  const missing = checks.filter((check) => !check.done && check.label !== 'Thème');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try {
      await action();
      setDecision(null);
      onActivity();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  const publish = () => run(async () => {
    if (!await work.save()) throw new Error('unsaved');
    const answer = await adminApi.publishExam(exam.id);
    setMeta(answer);
    setNotice(answer.retired ? 'Version publiée. L’examen est toujours hors ligne.' : 'L’examen est en ligne.');
  });
  const setOnline = (next: boolean) => run(async () => {
    const answer = await (next ? adminApi.reopenExam(exam.id) : adminApi.retireExam(exam.id));
    setMeta((current) => ({ ...current, retired: answer.retired }));
    setNotice(next ? 'L’examen est de nouveau en ligne.' : 'L’examen est hors ligne.');
  });
  const remove = () => run(async () => {
    await work.save();
    await adminApi.deleteExam(exam.id);
    navigate('/admin/examens', { replace: true });
  });

  const ask = (next: Decision) => { setFailure(null); setNotice(''); setDecision(next); };
  function askToPublish() {
    if (missing.length === 0) { ask('publish'); return; }
    setNotice('');
    setFailure(`Avant de publier, il reste : ${missing.map((check) => `${check.label.toLocaleLowerCase('fr')} (${check.detail?.toLocaleLowerCase('fr')})`).join(', ')}.`);
    navigate(base);
  }

  const tabs: WorkspaceTab[] = [
    { path: '', label: 'Vue d’ensemble' },
    { path: 'questions', label: 'Questions' },
    { path: 'presentation', label: 'Présentation' },
    { path: 'regles', label: 'Règles' },
    { path: 'variantes', label: 'Variantes' },
    { path: 'candidats', label: 'Candidats', todo: activity?.waiting, divided: true },
    { path: 'copies', label: 'Copies', todo: activity?.toGrade },
  ];

  const situation = meta.retired ? 'Hors ligne pour l’instant.'
    : !published ? 'Personne ne le voit avant la publication.'
      : upToDate ? 'Ce qui est écrit ici est ce que voient les candidats.'
        : 'Les candidats voient encore la version publiée, sans tes derniers changements.';

  return (
    <Workspace back={{ to: '/admin/examens', label: 'Tous les examens' }} base={base} tabs={tabs} current={section} menuLabel={form.title || 'Examen'}
      title={<TitleField label="Titre de l’examen" maxLength={200} value={form.title} onChange={(title) => work.update({ title })} />}
      state={meta.retired ? <StateDot tone="off">Hors ligne</StateDot> : published ? <StateDot tone="online">En ligne</StateDot> : <StateDot tone="draft">Brouillon</StateDot>}
      saving={form.title.trim() ? SAVE_LABEL[work.state] : 'Donne un titre pour enregistrer'}
      actions={upToDate
        ? meta.retired
          ? <button type="button" className="btn-primary" disabled={busy} onClick={() => void setOnline(true)}>Remettre en ligne</button>
          : <Link to={`/examens/${meta.slug}`} target="_blank" className="btn-secondary">Voir sur le site</Link>
        : <button type="button" className="btn-primary" disabled={busy || !form.title.trim()} onClick={askToPublish}>{published ? 'Publier les changements' : 'Publier'}</button>}
      menu={[
        { label: 'Voir comme un candidat', icon: Eye, onSelect: () => navigate(`${base}/apercu`) },
        ...(online ? [
          { label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`/examens/${meta.slug}`, '_blank', 'noopener') },
          { label: 'Mettre hors ligne', icon: EyeOff, onSelect: () => ask('retire') },
        ] : []),
        ...(meta.retired ? [{ label: 'Remettre en ligne', icon: Send, onSelect: () => void setOnline(true) }] : []),
        { label: 'Supprimer l’examen', icon: Trash2, danger: true, onSelect: () => ask('delete') },
      ]}>
      {notice && <p role="status" className="mb-4 text-sm text-success-ink">{notice}</p>}
      {(work.failure || (failure && !decision)) && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error/40 bg-error/10 p-4 text-sm text-t1">
          <p className="min-w-0 flex-1 basis-72 whitespace-pre-line">{work.failure ?? failure}</p>
          {work.failure && <button type="button" className="btn-secondary" onClick={() => void work.save()}>Réessayer</button>}
        </div>
      )}

      {section === '' && (
        <ExamOverview base={base} checks={checks} situation={situation} activity={activity} online={online} retired={meta.retired} busy={busy}
          onRetire={() => ask('retire')} onReopen={() => void setOnline(true)} onDelete={() => ask('delete')} />
      )}
      {section === 'questions' && <ExamQuestions steps={form.steps} onChange={(steps) => work.update({ steps })} uploadImage={uploadImage} />}
      {section === 'presentation' && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <PresentationFields value={form.presentation} onChange={(presentation) => work.update({ presentation })} uploadImage={uploadImage} />
          <Panel title="Thème et tags">
            <ClassificationFields examId={meta.id} categoryId={meta.categoryId} tagIds={meta.tagIds}
              onSaved={(filed) => setMeta((current) => ({ ...current, categoryId: filed.categoryId, tagIds: filed.tagIds }))} />
          </Panel>
        </div>
      )}
      {section === 'regles' && <div className="max-w-2xl"><Panel title="Règles de l’épreuve"><RulesFields value={form.rules} onChange={(rules) => work.update({ rules })} /></Panel></div>}
      {section === 'variantes' && <VariantsPanel examId={meta.id} onChanged={onActivity} />}
      {section === 'candidats' && <RegistrationsPanel examId={meta.id} onChanged={onActivity} />}
      {section === 'copies' && (item
        ? <AttemptReview key={item} examId={meta.id} id={Number(item)} back={`${base}/copies`} onChanged={onActivity} />
        : <AttemptsList examId={meta.id} base={`${base}/copies`} />)}

      <AdminConfirm open={decision === 'publish'} busy={busy} error={failure} title={published ? 'Publier les changements ?' : 'Publier cet examen ?'} label="Publier"
        description={published ? 'Les prochains candidats auront cette nouvelle version. Ceux qui ont déjà commencé gardent la leur.' : 'Il apparaît sur le site et les membres peuvent s’y inscrire.'}
        onCancel={() => setDecision(null)} onConfirm={() => void publish()} />
      <AdminConfirm open={decision === 'retire'} busy={busy} error={failure} title="Mettre cet examen hors ligne ?" label="Mettre hors ligne"
        description="Il disparaît du site et personne ne peut plus s’inscrire ni commencer. Les épreuves en cours se terminent et les certificats restent valables. Tu peux le remettre en ligne quand tu veux."
        onCancel={() => setDecision(null)} onConfirm={() => void setOnline(false)} />
      <AdminConfirm open={decision === 'delete'} busy={busy} error={failure} title="Supprimer cet examen ?"
        description={deletionText(form.title || 'Sans titre', activity)} typed={hasCandidates(activity) ? form.title : undefined}
        onCancel={() => setDecision(null)} onConfirm={() => void remove()} />
    </Workspace>
  );
}

/** Everything about one exam, from its first question to its last copy. */
export default function AdminExamWorkspace() {
  const { id: param, section = '', item } = useParams();
  const id = Number(param);
  const exam = useApi((signal) => afterSaves(() => adminApi.exam(id, signal)), [id]);
  const exams = useApi((signal) => adminApi.exams(signal), [id]);

  if (!SECTIONS.includes(section)) return <Navigate to={`/admin/examens/${param}`} replace />;
  if (exam.error) return <ErrorState title={exam.error.message} onRetry={exam.reload} />;
  if (!exam.data || exam.data.id !== id) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  return <OpenExam key={id} exam={exam.data} activity={exams.data?.find((row) => row.id === id)?.activity} section={section} item={item} onActivity={exams.reload} />;
}
