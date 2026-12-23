import { useState } from 'react';

import { AdminConfirm, AdminModal } from '@/components/admin/AdminTable';
import AttemptCertificate from '@/components/admin/exam/AttemptCertificate';
import RichText from '@/components/editor/RichText';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { adminExamImage } from '@/lib/examImages';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminAttemptReview, AdminExamAttempt, AdminReviewQuestion, ExamDeposit } from '@/services/types';

interface AttemptsPanelProps {
  examId: number;
}

const dayTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

function stateOf(attempt: AdminExamAttempt): string {
  if (attempt.result) return attempt.result.passed ? `Réussi, ${attempt.result.percent} %` : `Non réussi, ${attempt.result.percent} %`;
  if (attempt.status === 'IN_PROGRESS') return 'En cours';
  if (attempt.status === 'CANCELLED') return 'Annulée';
  return attempt.graded >= attempt.toGrade ? 'À publier' : `${attempt.graded}/${attempt.toGrade} notées`;
}

/** The attempts of an exam: who sat it, how far the grading is, and the copy itself to read and mark. */
export default function AttemptsPanel({ examId }: AttemptsPanelProps) {
  const attempts = useApi((signal) => adminApi.examAttempts(examId, signal), [examId]);
  const [open, setOpen] = useState<number | null>(null);

  if (attempts.error) return <ErrorState title={attempts.error.message} onRetry={attempts.reload} />;
  if (!attempts.data) return <p role="status" className="py-8 text-center text-sm text-t3">Chargement…</p>;
  if (open !== null) return <Review examId={examId} id={open} onBack={() => { setOpen(null); attempts.reload(); }} />;
  if (attempts.data.length === 0) return <p className="py-8 text-center text-sm text-t3">Personne n’a encore commencé cet examen.</p>;

  return (
    <ul className="max-w-3xl divide-y divide-line-soft rounded-card border border-line-soft">
      {attempts.data.map((attempt) => (
        <li key={attempt.id}>
          <button type="button" onClick={() => setOpen(attempt.id)} className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-left text-sm hover:bg-tint/5">
            <span className="min-w-0">
              <span className="block truncate font-semibold text-t1">{attempt.name} <span className="font-normal text-t3">· tentative {attempt.number}</span></span>
              <span className="block truncate text-t3">{attempt.email} · commencée le {dayTime.format(new Date(attempt.startedAt))}{attempt.submittedOnTime === false && ' · hors délai'}</span>
            </span>
            <span className="shrink-0 text-t2">{stateOf(attempt)}{attempt.result?.reviewRequestedAt && ' · relecture demandée'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Answer({ question, examId, attemptId }: { question: AdminReviewQuestion; examId: number; attemptId: number }) {
  const { answer } = question;
  if (answer === null || answer === undefined) return <p className="text-sm italic text-t3">Pas de réponse.</p>;
  if (question.type === 'DEPOSIT') {
    const file = answer as ExamDeposit;
    return (
      <p className="text-sm text-t1">
        <span className="break-all font-semibold">{file.name}</span>
        <button type="button" className="ml-3 text-gold-ink underline underline-offset-4" onClick={() => void adminApi.downloadExamDeposit(examId, attemptId, question.id, file.name)}>Télécharger</button>
      </p>
    );
  }
  if (Array.isArray(answer)) {
    return (
      <ol className="list-decimal space-y-1 pl-5 text-sm text-t1">
        {(answer as number[]).map((index, position) => <li key={position} className="[overflow-wrap:anywhere]">{question.options[index] ?? `Choix ${index + 1}`}</li>)}
      </ol>
    );
  }
  if (typeof answer === 'string') {
    return question.type === 'WRITTEN'
      ? <div className="rounded-lg border border-line-soft p-3 text-t1"><RichText value={answer} resolveImage={adminExamImage} /></div>
      : <p className="rounded-lg bg-noir-900 px-3 py-2 font-mono text-sm text-t1 [overflow-wrap:anywhere]">{answer}</p>;
  }
  return (
    <div className="space-y-2">
      {Object.entries(answer as Record<string, string>).map(([name, content]) => (
        <div key={name}>
          {name && <p className="font-mono text-xs text-t3">{name}</p>}
          <pre className="overflow-x-auto rounded-lg bg-noir-900 p-3 font-mono text-[0.85rem] text-t1">{content}</pre>
        </div>
      ))}
    </div>
  );
}

/** The right answer, shown to the grader beside what was given. */
function Expected({ question }: { question: AdminReviewQuestion }) {
  if (question.type === 'QUIZ' || question.type === 'SPOT') {
    return <p className="text-xs text-t3">Attendu : {question.correct.map((index) => question.options[index]).join(' · ')}</p>;
  }
  if (question.type === 'ORDER') return <p className="text-xs text-t3">Attendu : {question.options.join(' → ')}</p>;
  if (question.type === 'SHORT' && question.expected) return <p className="text-xs text-t3">Attendu pour sa variante : <span className="font-mono">{question.expected}</span></p>;
  return null;
}

function Grading({ question, onSave }: { question: AdminReviewQuestion; onSave: (points: number, comment: string) => Promise<void> }) {
  const [points, setPoints] = useState(question.grade ? String(question.grade.points) : '');
  const [comment, setComment] = useState(question.grade?.comment ?? '');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const value = Number(points);
  const valid = points !== '' && Number.isInteger(value) && value >= 0 && value <= question.points;
  const proposed = question.grade?.source === 'SUGGESTED';

  async function save() {
    setBusy(true);
    setFailure('');
    try {
      await onSave(value, comment);
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-line-soft pt-3 text-sm">
      <label className="block">
        <span className="block text-xs text-t3">Points sur {question.points}</span>
        <input type="number" min={0} max={question.points} value={points} onChange={(event) => setPoints(event.target.value)} className="input w-24" />
      </label>
      <label className="block min-w-0 flex-1">
        <span className="block text-xs text-t3">Remarque, lisible sur la page publique du certificat</span>
        <input type="text" maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} className="input w-full" />
      </label>
      <button type="button" className="btn-primary" disabled={!valid || busy} onClick={() => void save()}>{proposed ? 'Confirmer' : 'Enregistrer'}</button>
      {proposed && <p className="w-full text-xs text-gold-ink">La plateforme propose {question.grade?.points} point{question.grade && question.grade.points > 1 ? 's' : ''} : à confirmer.</p>}
      {question.grade?.source === 'AUTO' && <p className="w-full text-xs text-t3">Corrigé par la plateforme.</p>}
      {failure && <p role="alert" className="w-full text-error-ink">{failure}</p>}
    </div>
  );
}

function Review({ examId, id, onBack }: { examId: number; id: number; onBack: () => void }) {
  const loaded = useApi((signal) => adminApi.examAttempt(examId, id, signal), [examId, id]);
  const [fresh, setFresh] = useState<AdminAttemptReview | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [incident, setIncident] = useState<{ kind: 'cancel' } | { kind: 'withdraw'; blockId: string } | null>(null);
  const review = fresh ?? loaded.data;

  if (loaded.error) return <ErrorState title={loaded.error.message} onRetry={loaded.reload} />;
  if (!review) return <p role="status" className="py-8 text-center text-sm text-t3">Chargement…</p>;
  const sent = review.status === 'SUBMITTED';
  const frozen = review.result !== null;

  async function publish() {
    setBusy(true);
    setFailure('');
    try {
      await adminApi.publishExamResult(examId, id);
      setFresh(await adminApi.examAttempt(examId, id));
      setConfirming(false);
    } catch (error) {
      setConfirming(false);
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  async function settleIncident() {
    if (!incident) return;
    setBusy(true);
    setFailure('');
    try {
      setFresh(await (incident.kind === 'cancel' ? adminApi.cancelExamAttempt(examId, id) : adminApi.withdrawExamQuestion(examId, id, incident.blockId)));
      setIncident(null);
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <button type="button" onClick={onBack} className="min-h-11 text-sm text-t3 hover:text-t1">← Toutes les tentatives</button>
      <header className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-t1">{review.name} <span className="text-base font-normal text-t3">· tentative {review.number}</span></h2>
        <p className="text-sm text-t3">{review.email}</p>
        <p className="text-sm text-t2">
          Commencée le {dayTime.format(new Date(review.startedAt))}
          {review.submittedAt && `, envoyée le ${dayTime.format(new Date(review.submittedAt))}${review.submittedOnTime === false ? ' (le temps était écoulé)' : ''}`}.
        </p>
        <p className="text-sm text-t2">
          IA : {review.aiUsed === null ? 'pas de déclaration' : review.aiUsed ? `utilisée : ${review.aiNote}` : 'non utilisée'}.
          {' '}Onglet quitté {review.signals.TAB_LEFT ?? 0} fois, {review.signals.PASTE_REFUSED ?? 0} collage{(review.signals.PASTE_REFUSED ?? 0) > 1 ? 's' : ''} refusé{(review.signals.PASTE_REFUSED ?? 0) > 1 ? 's' : ''}.
        </p>
        {review.result?.reviewRequestedAt && <p className="text-sm text-gold-ink">Le candidat a demandé une relecture.</p>}
      </header>

      {review.steps.map((step, index) => (
        <section key={index} className="space-y-3">
          <h3 className="font-display text-lg font-semibold text-t1">Étape {index + 1} · {step.title}</h3>
          {step.blocks.filter((block) => block.type !== 'TEXT' && block.type !== 'RECALL' && block.type !== 'FILE').map((question) => (
            <article key={question.id} className="rounded-card border border-line-soft p-4">
              <div className="text-t1"><RichText value={question.prompt} resolveImage={adminExamImage} /></div>
              <div className="mt-3 space-y-2">
                <Answer question={question} examId={examId} attemptId={id} />
                <Expected question={question} />
              </div>
              {question.points > 0 && sent && !frozen && (
                <Grading key={`${question.id}-${question.grade?.points ?? 'x'}-${question.grade?.source ?? 'none'}`} question={question}
                  onSave={async (points, comment) => setFresh(await adminApi.gradeExamQuestion(examId, id, question.id, { points, comment }))} />
              )}
              {question.points > 0 && frozen && <p className="mt-3 border-t border-line-soft pt-3 text-sm text-t2">{question.grade?.points ?? 0} / {question.points} points</p>}
              {question.withdrawn && <p className="mt-3 border-t border-line-soft pt-3 text-sm text-gold-ink">Question retirée : elle ne compte plus dans aucune copie de cette version.</p>}
              {question.points > 0 && <button type="button" className="mt-2 min-h-9 text-xs text-t3 underline hover:text-t1" onClick={() => { setFailure(''); setIncident({ kind: 'withdraw', blockId: question.id }); }}>Question mal posée ? La retirer</button>}
            </article>
          ))}
        </section>
      ))}

      {failure && !incident && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
      {frozen && review.result && (
        <p className="rounded-card border border-gold-400/40 bg-gold-400/10 p-4 text-sm text-t1">
          Résultat publié : {review.result.points} / {review.result.maxPoints} points, {review.result.percent} %. {review.result.passed ? (review.result.distinction ? 'Réussi avec la distinction.' : 'Réussi.') : 'Non réussi.'}
        </p>
      )}
      {sent && !frozen && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={review.pending.length > 0 || busy} onClick={() => setConfirming(true)}>Publier le résultat</button>
          {review.pending.length > 0 && <p className="text-sm text-t3">Il reste {review.pending.length} question{review.pending.length > 1 ? 's' : ''} à noter ou à confirmer.</p>}
        </div>
      )}
      {review.result?.passed && <AttemptCertificate key={`${id}-${review.result.percent}`} attemptId={id} />}
      {review.status === 'IN_PROGRESS' && <p className="text-sm text-t3">Cette tentative n’est pas encore envoyée : elle se note une fois envoyée.</p>}
      {review.status === 'CANCELLED' && <p className="text-sm text-gold-ink">Tentative annulée : elle ne compte pas, et le candidat peut recommencer.</p>}
      {review.status !== 'CANCELLED' && !frozen && (
        <div className="border-t border-line-soft pt-4">
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => { setFailure(''); setIncident({ kind: 'cancel' }); }}>Annuler cette tentative</button>
          <p className="mt-2 text-xs text-t3">Pour une panne de notre côté ou un sujet erroné.</p>
        </div>
      )}
      <AdminConfirm open={incident !== null} busy={busy} error={failure || null}
        title={incident?.kind === 'withdraw' ? 'Retirer cette question ?' : 'Annuler cette tentative ?'}
        label={incident?.kind === 'withdraw' ? 'Retirer la question' : 'Annuler la tentative'} cancelLabel="Ne rien changer"
        description={incident?.kind === 'withdraw'
          ? 'Ses points sortent du total de toutes les copies de cette version, et les résultats déjà publiés sont recalculés. Un résultat ne peut que s’améliorer : si quelqu’un réussit grâce à cela, il reçoit un e-mail et son certificat. Cette décision ne s’annule pas. Pense à corriger la question dans l’éditeur, puis à publier une nouvelle version.'
          : 'Elle ne comptera pas. Le candidat reçoit un e-mail et peut recommencer tout de suite, avec une autre variante si l’examen en a. Ses réponses restent lisibles ici.'}
        onCancel={() => { setIncident(null); setFailure(''); }} onConfirm={() => void settleIncident()} />
      <AdminModal open={confirming} onClose={() => setConfirming(false)} title="Publier le résultat ?" busy={busy}
        description="Le candidat reçoit un e-mail et les notes ne bougent plus. Après un échec, sa prochaine tentative s’ouvre seule.">
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="btn-secondary">Pas encore</button>
          <button type="button" disabled={busy} onClick={() => void publish()} className="btn-primary">{busy ? 'Publication…' : 'Publier'}</button>
        </div>
      </AdminModal>
    </div>
  );
}
