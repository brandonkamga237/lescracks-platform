import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import AttemptCertificate from '@/components/admin/exam/AttemptCertificate';
import ReviewQuestion from '@/components/admin/exam/ReviewQuestion';
import { ArrowLeft } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminAttemptReview } from '@/services/types';

interface AttemptReviewProps {
  examId: number;
  id: number;
  back: string;
  /** A result went out or a copy was cancelled: the counts around are out of date. */
  onChanged: () => void;
}

type Decision = { kind: 'publish' } | { kind: 'cancel' } | { kind: 'withdraw'; blockId: string };

const SAYS: Record<Decision['kind'], { title: string; label: string; text: string }> = {
  publish: {
    title: 'Publier le résultat ?', label: 'Publier',
    text: 'Le candidat reçoit un e-mail et les notes ne bougent plus. S’il a échoué, sa prochaine tentative s’ouvre toute seule.',
  },
  cancel: {
    title: 'Annuler cette tentative ?', label: 'Annuler la tentative',
    text: 'Elle ne comptera pas. Le candidat reçoit un e-mail et peut recommencer tout de suite, avec une autre variante si l’examen en a. Ses réponses restent lisibles ici.',
  },
  withdraw: {
    title: 'Retirer cette question ?', label: 'Retirer la question',
    text: 'Ses points sortent du total de toutes les copies de cette version et les résultats déjà publiés sont recalculés, sans jamais baisser. Un candidat qui réussit grâce à cela reçoit un e-mail et son certificat. Cette décision ne s’annule pas.',
  },
};

const ASKED = (type: string) => type !== 'TEXT' && type !== 'RECALL' && type !== 'FILE';
const dayTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** A copy to read and mark: the questions in one column, where things stand and the decision beside them. */
export default function AttemptReview({ examId, id, back, onChanged }: AttemptReviewProps) {
  const loaded = useApi((signal) => adminApi.examAttempt(examId, id, signal), [examId, id]);
  const [fresh, setFresh] = useState<AdminAttemptReview | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const review = fresh?.id === id ? fresh : loaded.data;

  if (loaded.error) return <ErrorState title={loaded.error.message} onRetry={loaded.reload} />;
  if (!review) return <p role="status" className="py-8 text-center text-sm text-t3">Chargement…</p>;

  const frozen = review.result !== null;
  const gradable = review.status === 'SUBMITTED' && !frozen;
  const questions = review.steps.flatMap((step) => step.blocks).filter((block) => ASKED(block.type));
  const counted = questions.filter((question) => question.points > 0 && !question.withdrawn);
  const waiting = new Set(review.pending);
  const given = counted.filter((question) => !waiting.has(question.id)).reduce((sum, question) => sum + (question.grade?.points ?? 0), 0);
  const total = counted.reduce((sum, question) => sum + question.points, 0);
  const numbers = new Map(questions.map((question, index) => [question.id, index + 1]));

  async function settle() {
    if (!decision) return;
    setBusy(true);
    setFailure(null);
    try {
      if (decision.kind === 'publish') await adminApi.publishExamResult(examId, id);
      if (decision.kind === 'cancel') await adminApi.cancelExamAttempt(examId, id);
      if (decision.kind === 'withdraw') await adminApi.withdrawExamQuestion(examId, id, decision.blockId);
      setDecision(null);
      onChanged();
      setFresh(await adminApi.examAttempt(examId, id));
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  const ask = (next: Decision) => { setFailure(null); setDecision(next); };

  return (
    <div>
      <Link to={back} className="-mt-2 mb-3 inline-flex min-h-10 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Toutes les copies</Link>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <aside aria-label="Résumé de la copie" className="space-y-4 rounded-lg border border-line-soft bg-card p-4 text-sm xl:sticky xl:top-32 xl:order-last">
          <div>
            <h2 className="font-display text-lg font-semibold text-t1 [overflow-wrap:anywhere]">{review.name}</h2>
            <p className="break-all text-sm text-t3">{review.email}</p>
          </div>
          <dl className="space-y-2">
            <Line label="Tentative">{review.number}</Line>
            <Line label="Commencée">{dayTime.format(new Date(review.startedAt))}</Line>
            {review.submittedAt && <Line label="Rendue">{dayTime.format(new Date(review.submittedAt))}{review.submittedOnTime === false && ', hors délai'}</Line>}
            <Line label="Onglet quitté">{review.signals.TAB_LEFT ?? 0} fois</Line>
            <Line label="Collages refusés">{review.signals.PASTE_REFUSED ?? 0}</Line>
            <Line label="Aide de l’IA">{review.aiUsed === null ? 'Non précisé' : review.aiUsed ? 'Oui' : 'Non'}</Line>
          </dl>
          {review.aiUsed && review.aiNote && <p className="border-l-2 border-line pl-3 text-sm text-t2 [overflow-wrap:anywhere]">{review.aiNote}</p>}
          {review.result?.reviewRequestedAt && <p className="text-sm text-gold-ink">Ce candidat a demandé une relecture.</p>}

          <div className="space-y-3 border-t border-line-soft pt-4">
            {review.result ? (
              <p className="text-sm text-t1">
                <span className="block font-display text-2xl font-bold">{review.result.percent} %</span>
                {review.result.points} points sur {review.result.maxPoints}, {review.result.passed ? (review.result.distinction ? 'réussi avec distinction' : 'réussi') : 'non réussi'}.
              </p>
            ) : gradable ? (
              <>
                <p className="text-sm text-t2"><span className="font-display text-2xl font-bold tabular-nums text-t1">{given}</span> sur {total} points, il en faut {review.passPercent} %.</p>
                {review.pending.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm text-t3">Encore à noter :</p>
                    <ul className="flex flex-wrap gap-2">
                      {review.pending.map((blockId) => <li key={blockId}><a href={`#question-${blockId}`} className="grid h-9 min-w-9 place-items-center rounded border border-gold-400/40 px-2 tabular-nums text-gold-ink hover:bg-gold-400/10">{numbers.get(blockId) ?? '?'}</a></li>)}
                    </ul>
                  </div>
                )}
                <button type="button" className="btn-primary w-full" disabled={review.pending.length > 0 || busy} onClick={() => ask({ kind: 'publish' })}>Publier le résultat</button>
              </>
            ) : <p className="text-sm text-t3">{review.status === 'CANCELLED' ? 'Tentative annulée : elle ne compte pas et le candidat peut recommencer.' : 'L’épreuve est en cours. La copie se corrige une fois rendue.'}</p>}
            {review.result?.passed && <AttemptCertificate key={review.result.percent} attemptId={id} />}
            {review.status !== 'CANCELLED' && !frozen && <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => ask({ kind: 'cancel' })}>Annuler la tentative</button>}
          </div>
        </aside>

        <div className="min-w-0 space-y-8">
          {review.steps.map((step, index) => (
            <section key={index} className="space-y-3">
              <h3 className="font-display text-base font-semibold text-t1">Étape {index + 1} : {step.title}</h3>
              {step.blocks.filter((block) => ASKED(block.type)).map((question) => (
                <ReviewQuestion key={question.id} question={question} number={numbers.get(question.id) ?? 0} examId={examId} attemptId={id} gradable={gradable} frozen={frozen}
                  onGrade={async (points, comment) => setFresh(await adminApi.gradeExamQuestion(examId, id, question.id, { points, comment }))}
                  onWithdraw={() => ask({ kind: 'withdraw', blockId: question.id })} />
              ))}
            </section>
          ))}
        </div>
      </div>

      <AdminConfirm open={decision !== null} busy={busy} error={failure} danger={decision?.kind !== 'publish'}
        title={decision ? SAYS[decision.kind].title : ''} description={decision ? SAYS[decision.kind].text : ''} label={decision ? SAYS[decision.kind].label : ''} cancelLabel="Pas maintenant"
        onCancel={() => { setDecision(null); setFailure(null); }} onConfirm={() => void settle()} />
    </div>
  );
}

const Line = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4"><dt className="text-t3">{label}</dt><dd className="text-right text-t1">{children}</dd></div>
);
