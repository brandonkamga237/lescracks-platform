import { useState } from 'react';

import { Check } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { ExamSitting } from '@/services/types';

interface ExamResultCardProps {
  sitting: ExamSitting;
  /** The sitting as it stands after the member asked for a review. */
  onChange: (sitting: ExamSitting) => void;
}

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const REVIEW_DAYS = 7;

/** What the team published: the score, how each step went, when to try again. Never the answers. */
export default function ExamResultCard({ sitting, onChange }: ExamResultCardProps) {
  const { result } = sitting;
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  if (!result) return null;
  // eslint-disable-next-line react-hooks/purity
  const reviewOpen = !result.reviewRequestedAt && Date.now() < Date.parse(result.publishedAt) + REVIEW_DAYS * 86_400_000;

  async function askForReview() {
    setBusy(true);
    setFailure('');
    try {
      onChange(await api.requestExamReview(sitting.examSlug));
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La demande a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Ton résultat" className="w-full space-y-5 rounded-card border border-line-soft bg-card p-5 sm:p-6">
      <header>
        <p className="label text-gold-ink">{result.passed ? (result.distinction ? 'Réussi avec distinction' : 'Réussi') : 'Pas cette fois'}</p>
        <p className="mt-1 font-display text-4xl font-bold tabular-nums text-t1">{result.percent} %</p>
        <p className="text-sm text-t3">{result.points} points sur {result.maxPoints}</p>
      </header>
      <ul className="divide-y divide-line-soft rounded-lg border border-line-soft">
        {result.steps.map((step) => (
          <li key={step.title} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="min-w-0 text-t1 [overflow-wrap:anywhere]">{step.title}</span>
            <span className={`inline-flex shrink-0 items-center gap-1.5 font-medium ${step.acquired ? 'text-gold-ink' : 'text-t3'}`}>
              {step.acquired && <Check className="h-4 w-4" aria-hidden />}{step.acquired ? 'Acquise' : 'À revoir'}
            </span>
          </li>
        ))}
      </ul>
      {!result.passed && sitting.nextAttemptAt && (
        <p className="text-sm text-t2">Tu pourras retenter cet examen à partir du {day.format(new Date(sitting.nextAttemptAt))}, avec un autre sujet. Reprends les étapes à revoir d’ici là.</p>
      )}
      {result.reviewRequestedAt
        ? <p className="text-sm text-t2">Ta demande de relecture est enregistrée : l’équipe relit ta copie.</p>
        : reviewOpen && (
          <div className="space-y-2">
            <p className="text-sm text-t3">Un point te semble injuste ? Tu peux demander une relecture de ta copie, une seule fois, pendant {REVIEW_DAYS} jours.</p>
            <Button variant="secondary" disabled={busy} onClick={() => void askForReview()}>{busy ? 'Envoi…' : 'Demander une relecture'}</Button>
          </div>
        )}
      {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
    </section>
  );
}
