import { useEffect, useRef, useState } from 'react';

import RichText from '@/components/editor/RichText';
import DisplaySettings from '@/components/exam/DisplaySettings';
import ExamCover from '@/components/exam/ExamCover';
import ExamPlan from '@/components/exam/ExamPlan';
import QuestionCard from '@/components/exam/QuestionCard';
import { Bell, Clock, ListTodo, X } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useStoredChoice } from '@/hooks/useStoredChoice';
import { CALLOUTS } from '@/lib/callouts';
import { asksAnswer, formatRemaining, isAnswered, reminderPassed, type Answer, type Answers } from '@/lib/examSession';
import { stepPoints } from '@/lib/exam';
import { TEXT_SIZES } from '@/lib/readingSettings';
import type { ExamDeposit, ExamStep } from '@/services/types';

/** What turns the sheet from a preview into a sitting: the server's clock, the saved answers and where answers go. */
export interface LiveSitting {
  /** The end of the time, in this device's clock. */
  deadline: number;
  initialAnswers: Answers;
  deposits: Record<string, ExamDeposit>;
  onAnswer: (blockId: string, answer: Answer) => void;
  onDeposit: (blockId: string, file: File) => Promise<void>;
  onPasteRefused: () => void;
  onSubmit: (declaration: { aiUsed: boolean; aiNote: string }) => Promise<void>;
  saveState: 'saved' | 'saving' | 'failed';
}

interface ExamSheetProps {
  title: string;
  cover: string;
  steps: ExamStep[];
  durationMinutes: number;
  resolveImage: (src: string) => string;
  /** The candidate's working file, when the exam hands one out. */
  workFile?: { name: string; onDownload: () => void } | null;
  /** Leaves the preview. */
  onFinish: () => void;
  live?: LiveSitting;
}

const anchor = (id: string) => `question-${id}`;
const goTo = (id: string) => document.getElementById(anchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** The exam as it is sat: the clock, the plan of the questions, and one long page. */
export default function ExamSheet({ title, cover, steps, durationMinutes, resolveImage, workFile, onFinish, live }: ExamSheetProps) {
  const [answers, setAnswers] = useState<Answers>(live?.initialAnswers ?? {});
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(new Set());
  const [end, setEnd] = useState(() => live?.deadline ?? Date.now() + durationMinutes * 60_000);
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.round(((live?.deadline ?? Date.now() + durationMinutes * 60_000) - Date.now()) / 1000)));
  const [declaration, setDeclaration] = useState<{ aiUsed: boolean | null; aiNote: string }>({ aiUsed: null, aiNote: '' });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [reminder, setReminder] = useState<number | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [textSize, setTextSize] = useStoredChoice('reading:size', TEXT_SIZES, 'medium');
  const before = useRef(Math.max(0, Math.round(((live?.deadline ?? Date.now() + durationMinutes * 60_000) - Date.now()) / 1000)));

  useEffect(() => {
    // Read from the end time: a sleeping tab comes back to the right count.
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      const passed = reminderPassed(before.current, left, durationMinutes * 60);
      before.current = left;
      setRemaining(left);
      if (passed) setReminder(passed);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [end, durationMinutes]);

  const questions = steps.flatMap((step) => step.blocks.filter(asksAnswer));
  const numbers = new Map(questions.map((block, index) => [block.id, index + 1]));
  const done = (block: ExamStep['blocks'][number]) => (block.type === 'DEPOSIT' && live ? Boolean(live.deposits[block.id]) : isAnswered(block, answers[block.id]));
  const answered = questions.filter(done);
  const missing = questions.filter((block) => !done(block));
  const toReview = questions.filter((block) => flagged.has(block.id));
  const over = remaining === 0;

  const toggleFlag = (id: string) => setFlagged((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const write = (id: string, answer: Answer) => {
    setAnswers((current) => ({ ...current, [id]: answer }));
    live?.onAnswer(id, answer);
  };

  async function send() {
    if (!live || declaration.aiUsed === null) return;
    setSending(true);
    setSendError('');
    try {
      await live.onSubmit({ aiUsed: declaration.aiUsed, aiNote: declaration.aiNote });
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'L’envoi a échoué. Réessaie.');
    } finally {
      setSending(false);
    }
  }
  const declared = declaration.aiUsed === false || (declaration.aiUsed === true && declaration.aiNote.trim().length > 0);

  const select = (id: string) => {
    setPlanOpen(false);
    goTo(id);
  };
  const plan = <ExamPlan steps={steps} numbers={numbers} answers={answers} flagged={flagged} onSelect={select} />;
  const reminderText = missing.length
    ? `Encore ${missing.length} question${missing.length > 1 ? 's' : ''} sans réponse : tu as le temps de les reprendre.`
    : 'Tu as répondu à tout : relis tranquillement.';

  return (
    <div data-text-size={textSize} className="min-h-[100dvh] bg-page text-t2 [--editor-top:3.5rem]">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-page">
        {/* One slim line: every pixel of it is taken from the questions. */}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1.5 px-3 py-1.5 sm:gap-x-3 sm:px-4">
          <p className="min-w-0 flex-1 truncate font-display text-sm font-semibold text-t1 max-sm:sr-only">
            {title}
            {live
              ? <span role="status" className={`ml-2 font-sans text-xs font-normal ${live.saveState === 'failed' ? 'text-error-ink' : 'text-t3'}`}>{live.saveState === 'saving' ? 'Enregistrement…' : live.saveState === 'failed' ? 'Enregistrement impossible : on réessaie' : 'Tout est enregistré'}</span>
              : <span className="ml-2 font-sans text-xs font-normal text-gold-ink">Aperçu : rien n’est envoyé</span>}
          </p>
          <p role="timer" aria-label="Temps restant" className={`flex items-center gap-1.5 font-mono text-base tabular-nums max-sm:mr-auto ${remaining <= 600 ? 'text-error-ink' : 'text-t1'}`}>
            <Clock className="h-4 w-4" aria-hidden />{formatRemaining(remaining)}
          </p>
          {!live && <button type="button" onClick={() => setEnd((current) => current - 30 * 60_000)} className="h-9 rounded-control px-2 text-xs text-t4 underline underline-offset-4 hover:text-t1 max-sm:hidden" title="Pour essayer les rappels">− 30 min</button>}
          <Button variant="quiet" size="sm" className="border border-line px-3 lg:hidden" onClick={() => setPlanOpen((open) => !open)} aria-expanded={planOpen} aria-label={`Plan de l’examen, ${answered.length} sur ${questions.length} répondues`}>
            <ListTodo className="h-4 w-4 max-[359px]:hidden" aria-hidden />{answered.length}/{questions.length}
          </Button>
          <Button variant="secondary" size="sm" className="px-3" onClick={() => setFinishing(true)}>Terminer</Button>
          <DisplaySettings size={textSize} onSizeChange={setTextSize} />
        </div>
        <div aria-hidden className="h-0.5 bg-tint/5">
          <div className="h-full bg-gold-400 transition-[width]" style={{ width: `${questions.length ? (answered.length / questions.length) * 100 : 0}%` }} />
        </div>
        {planOpen && <div className="max-h-[60dvh] overflow-y-auto border-t border-line-soft px-4 py-4 lg:hidden">{plan}</div>}
        {live && over && (
          <div role="alert" className="border-t border-gold-400/40 bg-gold-400/10">
            <p className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2 text-sm text-t1">
              <span className="flex-1">Le temps est écoulé. Les réponses ne bougent plus ; un fichier peut encore être déposé quelques minutes.</span>
              <Button size="sm" onClick={() => setFinishing(true)}>Envoyer</Button>
            </p>
          </div>
        )}
        {reminder && (
          <div role="alert" className="border-t border-gold-400/40 bg-gold-400/10">
            <p className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm text-t1">
              <Bell className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden />
              <span className="flex-1">Il te reste {reminder} minutes. {reminderText}</span>
              <button type="button" onClick={() => setReminder(null)} aria-label="Fermer le rappel" className="rounded p-1 text-t3 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
            </p>
          </div>
        )}
      </header>

      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-6 sm:py-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-card border border-line-soft bg-card p-4 lg:sticky lg:top-16 lg:block">{plan}</div>
        <main className="reading-text mx-auto w-full min-w-0 max-w-[48rem] space-y-10">
          <div className="relative isolate overflow-hidden rounded-card bg-ink">
            <ExamCover src={cover} className="absolute inset-0 -z-10" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
            <div className="max-w-md space-y-1 p-4 sm:p-5">
              <p className="font-display text-xl font-bold text-white">C’est parti !</p>
              <p className="text-sm leading-relaxed text-white/85">Lis chaque question en entier, puis avance dans l’ordre que tu veux.</p>
            </div>
          </div>

          {steps.map((step, index) => {
            const count = step.blocks.filter(asksAnswer).length;
            return (
              <section key={index} aria-labelledby={`step-title-${index}`} className="space-y-5">
                <header className="border-b border-line pb-3">
                  <p className="label text-gold-ink">Étape {index + 1} sur {steps.length}</p>
                  <h2 id={`step-title-${index}`} className="mt-1 font-display text-2xl font-bold tracking-tight text-t1 [overflow-wrap:anywhere] sm:text-3xl">{step.title}</h2>
                  <p className="mt-1 text-sm text-t3">{count} question{count > 1 ? 's' : ''} · {stepPoints(step)} points</p>
                </header>
                {step.blocks.map((block) => {
                  const number = numbers.get(block.id);
                  if (number !== undefined) {
                    return (
                      <QuestionCard key={block.id} id={anchor(block.id)} block={block} number={number} answer={answers[block.id]}
                        answered={done(block)} flagged={flagged.has(block.id)} closed={over} resolveImage={resolveImage}
                        onAnswer={(answer) => write(block.id, answer)} onToggleFlag={() => toggleFlag(block.id)}
                        onPasteRefused={live?.onPasteRefused}
                        deposit={live ? { current: live.deposits[block.id] ?? null, send: (file) => live.onDeposit(block.id, file) } : undefined} />
                    );
                  }
                  if (block.type === 'RECALL') {
                    return (
                      <aside key={block.id} id={anchor(block.id)} className={`scroll-mt-20 rounded-r-card border-l-4 p-5 ${CALLOUTS.reminder.frame}`}>
                        <p className={`label mb-2 ${CALLOUTS.reminder.ink}`}>{CALLOUTS.reminder.label}</p>
                        <RichText value={block.prompt} resolveImage={resolveImage} />
                      </aside>
                    );
                  }
                  return (
                    <div key={block.id} id={anchor(block.id)} className="scroll-mt-20 space-y-4 px-1">
                      <RichText value={block.prompt} resolveImage={resolveImage} />
                      {block.type === 'FILE' && (workFile ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-control px-4 py-4 text-sm">
                          <span className="min-w-0 break-all text-t2">{workFile.name}</span>
                          <Button variant="secondary" onClick={workFile.onDownload}>Télécharger</Button>
                        </div>
                      ) : (
                        <p className="rounded-card border border-dashed border-control px-4 py-4 text-sm text-t3">Ton fichier de travail apparaîtra ici le jour de l’examen.</p>
                      ))}
                    </div>
                  );
                })}
              </section>
            );
          })}

          <div className="space-y-3 rounded-card border border-gold-400/40 bg-gold-400/10 p-6 text-center">
            <p className="font-display text-lg font-semibold text-t1">Tu es arrivé au bout. Prends une minute pour relire.</p>
            <Button size="lg" onClick={() => setFinishing(true)}>Terminer l’examen</Button>
          </div>
        </main>
      </div>

      <Dialog open={finishing || (over && !live)} onOpenChange={(open) => { if (!over || live) setFinishing(open); }}>
        <DialogContent>
          <DialogTitle className="font-display text-xl font-semibold text-t1">{over ? 'C’est l’heure !' : 'Tu as fini ?'}</DialogTitle>
          <DialogDescription className="text-sm text-t3">
            {live ? 'Une fois envoyé, l’examen ne bouge plus. Tu ne pourras ni relire, ni corriger.' : over ? 'Pendant un vrai examen, tout ce que tu as écrit part automatiquement. Rien n’est perdu.' : 'Une fois envoyées, tes réponses ne bougent plus. Jette un dernier œil si tu en as envie.'}
          </DialogDescription>
          {[['Sans réponse pour l’instant', missing], ['Tu voulais revoir', toReview]].map(([label, list]) => (list as typeof questions).length > 0 && (
            <div key={label as string}>
              <p className="text-sm font-semibold text-t1">{label as string}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(list as typeof questions).map((block) => (
                  <button key={block.id} type="button" disabled={over} onClick={() => { setFinishing(false); window.setTimeout(() => goTo(block.id), 250); }}
                    className="min-h-10 rounded-control border border-control px-3 text-xs text-t1 disabled:opacity-60">Question {numbers.get(block.id)}</button>
                ))}
              </div>
            </div>
          ))}
          {!over && missing.length === 0 && toReview.length === 0 && <p className="text-sm text-t2">Tu as répondu à toutes les questions.</p>}
          {live && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-t1">As-tu utilisé une IA pendant l’examen ?</legend>
              {[[false, 'Non, je n’en ai pas utilisé'], [true, 'Oui, j’en ai utilisé une']].map(([value, label]) => (
                <label key={String(value)} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-t1">
                  <input type="radio" name="ai-used" className="h-4 w-4 accent-gold-400" checked={declaration.aiUsed === value} onChange={() => setDeclaration((current) => ({ ...current, aiUsed: value as boolean }))} />
                  {label as string}
                </label>
              ))}
              {declaration.aiUsed && (
                <textarea aria-label="Où et comment tu as utilisé une IA" maxLength={2000} rows={3} value={declaration.aiNote}
                  onChange={(event) => setDeclaration((current) => ({ ...current, aiNote: event.target.value }))}
                  placeholder="Pour quelle question, avec quel outil, pour quoi faire ?" className="w-full rounded-lg border border-control bg-page px-3.5 py-2.5 text-sm text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none" />
              )}
            </fieldset>
          )}
          {sendError && <p role="alert" className="text-sm text-error-ink">{sendError}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {(!over || live) && <Button variant="secondary" onClick={() => setFinishing(false)}>Continuer</Button>}
            {live
              ? <Button disabled={!declared || sending} onClick={() => void send()}>{sending ? 'Envoi…' : 'Envoyer l’examen'}</Button>
              : <Button onClick={onFinish}>Quitter l’aperçu</Button>}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
