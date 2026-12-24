import { useState } from 'react';

import RichText from '@/components/editor/RichText';
import { adminExamImage } from '@/lib/examImages';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminReviewQuestion, ExamDeposit } from '@/services/types';

interface ReviewQuestionProps {
  question: AdminReviewQuestion;
  number: number;
  examId: number;
  attemptId: number;
  /** The copy is sent and its result is not out: it can be marked. */
  gradable: boolean;
  frozen: boolean;
  onGrade: (points: number, comment: string) => Promise<void>;
  onWithdraw: () => void;
}

/** One question of a copy: what was asked, what was given, what was expected, and the mark. */
export default function ReviewQuestion({ question, number, examId, attemptId, gradable, frozen, onGrade, onWithdraw }: ReviewQuestionProps) {
  return (
    <article id={`question-${question.id}`} className="scroll-mt-32 rounded-lg border border-line-soft bg-card">
      <div className="space-y-4 p-4">
        <div className="flex gap-3">
          <span className="w-5 shrink-0 text-sm tabular-nums text-t4">{number}</span>
          <div className="min-w-0 flex-1 text-t1"><RichText value={question.prompt} resolveImage={adminExamImage} /></div>
        </div>
        <div className="sm:pl-8">
          <h4 className="mb-1.5 text-xs font-medium text-t4">Sa réponse</h4>
          <Answer question={question} examId={examId} attemptId={attemptId} />
          <Expected question={question} />
        </div>
      </div>
      {question.withdrawn && <p className="border-t border-line-soft px-4 py-3 text-sm text-gold-ink">Question retirée : elle ne compte plus dans aucune copie de cette version.</p>}
      {question.points > 0 && !question.withdrawn && (
        <div className="border-t border-line-soft p-4">
          {gradable
            ? <Grading key={`${question.grade?.points ?? 'x'}-${question.grade?.source ?? 'none'}`} question={question} onSave={onGrade} />
            : <p className="text-sm text-t2">{frozen ? `${question.grade?.points ?? 0} sur ${question.points} points` : `${question.points} points`}{question.grade?.comment && <span className="block text-t3">{question.grade.comment}</span>}</p>}
          <button type="button" className="mt-2 min-h-9 text-xs text-t3 underline underline-offset-4 hover:text-t1" onClick={onWithdraw}>Question mal posée, la retirer</button>
        </div>
      )}
    </article>
  );
}

function Answer({ question, examId, attemptId }: { question: AdminReviewQuestion; examId: number; attemptId: number }) {
  const [failed, setFailed] = useState(false);
  const { answer } = question;
  if (answer === null || answer === undefined) return <p className="text-sm text-t3">Pas de réponse.</p>;
  if (question.type === 'DEPOSIT') {
    const file = answer as ExamDeposit;
    return (
      <div className="text-sm">
        <span className="break-all font-medium text-t1">{file.name}</span>
        <button type="button" className="ml-3 min-h-9 text-gold-ink underline underline-offset-4"
          onClick={() => { setFailed(false); adminApi.downloadExamDeposit(examId, attemptId, question.id, file.name).catch(() => setFailed(true)); }}>Télécharger</button>
        {failed && <p role="alert" className="text-error-ink">Le téléchargement a échoué. Réessaie.</p>}
      </div>
    );
  }
  if (Array.isArray(answer)) {
    return (
      <ol className={`space-y-1 pl-5 text-sm text-t1 ${question.type === 'ORDER' ? 'list-decimal' : 'list-disc'}`}>
        {(answer as number[]).map((index, position) => <li key={position} className="[overflow-wrap:anywhere]">{question.options[index] ?? `Choix ${index + 1}`}</li>)}
      </ol>
    );
  }
  if (typeof answer === 'string') {
    return question.type === 'WRITTEN'
      ? <div className="rounded border border-line-soft p-3 text-t1"><RichText value={answer} resolveImage={adminExamImage} /></div>
      : <p className="rounded bg-noir-900 px-3 py-2 font-mono text-sm text-t1 [overflow-wrap:anywhere]">{answer}</p>;
  }
  return (
    <div className="space-y-2">
      {Object.entries(answer as Record<string, string>).map(([name, content]) => (
        <div key={name}>
          {name && <p className="font-mono text-xs text-t3">{name}</p>}
          <pre className="overflow-x-auto rounded bg-noir-900 p-3 font-mono text-[0.85rem] text-t1">{content}</pre>
        </div>
      ))}
    </div>
  );
}

function Expected({ question }: { question: AdminReviewQuestion }) {
  let expected: string[] = [];
  if (question.type === 'QUIZ' || question.type === 'SPOT') expected = question.correct.map((index) => question.options[index]);
  if (question.type === 'ORDER') expected = question.options;
  if (question.type === 'SHORT' && question.expected) expected = [question.expected];
  if (expected.length === 0) return null;
  const List = question.type === 'ORDER' ? 'ol' : 'ul';
  return (
    <div className="mt-4">
      <h4 className="mb-1.5 text-xs font-medium text-t4">{question.type === 'SHORT' ? 'Attendu pour sa variante' : 'Attendu'}</h4>
      <List className={`space-y-1 pl-5 text-sm text-t2 ${question.type === 'ORDER' ? 'list-decimal' : 'list-disc'} ${question.type === 'SHORT' ? 'font-mono' : ''}`}>
        {expected.map((line, index) => <li key={index} className="[overflow-wrap:anywhere]">{line}</li>)}
      </List>
    </div>
  );
}

function Grading({ question, onSave }: { question: AdminReviewQuestion; onSave: (points: number, comment: string) => Promise<void> }) {
  const [points, setPoints] = useState(question.grade ? String(question.grade.points) : '');
  const [comment, setComment] = useState(question.grade?.comment ?? '');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const value = Number(points);
  const valid = points !== '' && Number.isInteger(value) && value >= 0 && value <= question.points;
  const proposed = question.grade?.source === 'SUGGESTED';
  const says = proposed ? `La plateforme propose ${question.grade!.points} point${question.grade!.points > 1 ? 's' : ''}.` : question.grade?.source === 'AUTO' ? 'Corrigé par la plateforme.' : '';

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) return;
    setBusy(true);
    setFailure('');
    try {
      await onSave(value, comment);
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La note n’a pas été enregistrée. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="flex flex-wrap items-end gap-3 text-sm">
      <label className="text-xs text-t3">Points sur {question.points}
        <input type="number" min={0} max={question.points} value={points} onChange={(event) => setPoints(event.target.value)} className="input mt-1.5 block w-24" />
      </label>
      <label className="min-w-0 flex-1 basis-60 text-xs text-t3">Remarque, visible sur la page du certificat
        <input type="text" maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} className="input mt-1.5" />
      </label>
      <button type="submit" className={question.grade && !proposed ? 'btn-secondary' : 'btn-primary'} disabled={!valid || busy}>{proposed ? 'Confirmer' : question.grade ? 'Corriger la note' : 'Noter'}</button>
      {says && <p className={`w-full text-xs ${proposed ? 'text-gold-ink' : 'text-t3'}`}>{says}</p>}
      {failure && <p role="alert" className="w-full text-sm text-error-ink">{failure}</p>}
    </form>
  );
}
