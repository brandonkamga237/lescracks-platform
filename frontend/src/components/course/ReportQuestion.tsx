import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { fieldClass } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';

interface ReportQuestionProps {
  questionId: number;
}

/** Lets a member tell the team a question is wrong or unclear, with a word of explanation if they wish. */
export default function ReportQuestion({ questionId }: ReportQuestionProps) {
  const field = useId();
  const [step, setStep] = useState<'idle' | 'writing' | 'sent'>('idle');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  async function send() {
    setBusy(true);
    setFailure('');
    try {
      await api.reportQuestion(questionId, reason.trim() || undefined);
      setStep('sent');
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'Le signalement a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'sent') return <p role="status" className="mt-3 text-xs text-t3">Merci, l’équipe va relire cette question.</p>;
  if (step === 'idle') return <button type="button" onClick={() => setStep('writing')} className="mt-3 min-h-11 text-xs text-t4 underline-offset-2 hover:text-t2 hover:underline">Signaler un problème avec cette question</button>;
  return (
    <div className="mt-3 space-y-3 border-t border-line-soft pt-3">
      <label htmlFor={field} className="block text-xs text-t3">Qu’est-ce qui ne va pas ? (facultatif)</label>
      <textarea id={field} rows={2} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} className={cn(fieldClass, 'h-auto py-2 text-sm')} />
      {failure && <p role="alert" className="text-sm text-t1">{failure}</p>}
      <div className="flex gap-3">
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void send()}>{busy ? 'Envoi…' : 'Envoyer'}</Button>
        <Button type="button" variant="quiet" disabled={busy} onClick={() => setStep('idle')}>Annuler</Button>
      </div>
    </div>
  );
}
