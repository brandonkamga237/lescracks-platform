import { useEffect, useRef, useState } from 'react';

import ReadingSettings from '@/components/blog/ReadingSettings';
import RichText from '@/components/editor/RichText';
import AnswerField from '@/components/exam/AnswerField';
import { Bell, Clock, Flag, X } from '@/components/icons';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useStoredChoice } from '@/hooks/useStoredChoice';
import { CALLOUTS } from '@/lib/callouts';
import { asksAnswer, formatRemaining, isAnswered, reminderPassed, type Answers } from '@/lib/examSession';
import { PALETTES, TEXT_SIZES } from '@/lib/readingSettings';
import type { ExamStep } from '@/services/types';

interface ExamSheetProps {
  title: string;
  steps: ExamStep[];
  durationMinutes: number;
  resolveImage: (src: string) => string;
  /** Leaves the sitting. */
  onFinish: () => void;
}

const anchor = (id: string) => `question-${id}`;
const goTo = (id: string) => document.getElementById(anchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** The exam as it is sat: the clock, the plan of the questions, and one long page. */
export default function ExamSheet({ title, steps, durationMinutes, resolveImage, onFinish }: ExamSheetProps) {
  const [answers, setAnswers] = useState<Answers>({});
  const [flagged, setFlagged] = useState<ReadonlySet<string>>(new Set());
  const [end, setEnd] = useState(() => Date.now() + durationMinutes * 60_000);
  const [remaining, setRemaining] = useState(durationMinutes * 60);
  const [reminder, setReminder] = useState<number | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [palette, setPalette] = useStoredChoice('reading:palette', PALETTES, 'night');
  const [textSize, setTextSize] = useStoredChoice('reading:size', TEXT_SIZES, 'medium');
  const before = useRef(durationMinutes * 60);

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
  const answered = questions.filter((block) => isAnswered(block, answers[block.id]));
  const missing = questions.filter((block) => !isAnswered(block, answers[block.id]));
  const toReview = questions.filter((block) => flagged.has(block.id));
  const over = remaining === 0;

  const toggleFlag = (id: string) => setFlagged((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const plan = (
    <nav aria-label="Plan de l’examen" className="space-y-4">
      <div>
        <p className="text-sm text-t2"><strong className="text-t1">{answered.length}</strong> sur {questions.length} répondues</p>
        <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-noir-700">
          <div className="h-full bg-gold-400 transition-[width]" style={{ width: `${questions.length ? (answered.length / questions.length) * 100 : 0}%` }} />
        </div>
      </div>
      {steps.map((step, index) => (
        <div key={index}>
          <p className="text-sm font-semibold text-t1">{index + 1}. {step.title}</p>
          <ol className="mt-2 flex flex-wrap gap-1.5">
            {step.blocks.filter(asksAnswer).map((block) => {
              const done = isAnswered(block, answers[block.id]);
              const marked = flagged.has(block.id);
              return (
                <li key={block.id}>
                  <button type="button" onClick={() => { setPlanOpen(false); goTo(block.id); }}
                    aria-label={`Question ${numbers.get(block.id)}${done ? ', répondue' : ', sans réponse'}${marked ? ', à revoir' : ''}`}
                    className={`relative flex h-9 w-9 items-center justify-center rounded border font-mono text-xs ${done ? 'border-gold-400 bg-gold-400/15 text-t1' : 'border-line text-t3 hover:text-t1'}`}>
                    {numbers.get(block.id)}
                    {marked && <Flag className="absolute -right-1 -top-1 h-3.5 w-3.5 text-tone-warning" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );

  return (
    <div data-palette={palette} data-text-size={textSize} className="min-h-[100dvh] text-t2 [--editor-top:4.5rem]">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-[var(--surface-0)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
          <p className="min-w-0 basis-full sm:flex-1 sm:basis-0">
            <span className="block truncate font-display text-sm font-semibold text-t1">{title}</span>
            <span className="block text-xs text-gold-ink">Aperçu : rien n’est enregistré</span>
          </p>
          <p role="timer" aria-label="Temps restant" className={`flex items-center gap-2 font-mono text-lg tabular-nums ${remaining <= 600 ? 'text-error-ink' : 'text-t1'}`}>
            <Clock className="h-4 w-4" aria-hidden />{formatRemaining(remaining)}
          </p>
          <button type="button" onClick={() => setEnd((current) => current - 30 * 60_000)} className="min-h-11 rounded-control border border-dashed border-line px-3 text-xs text-t3 hover:text-t1" title="Pour essayer les rappels">− 30 min</button>
          <button type="button" onClick={() => setPlanOpen((open) => !open)} aria-expanded={planOpen} className="min-h-11 rounded-control border border-line px-3 text-sm text-t2 lg:hidden">Plan {answered.length}/{questions.length}</button>
          <button type="button" className="btn-primary" onClick={() => setFinishing(true)}>Terminer</button>
          {/* Last, so the panel it opens takes a row of its own under everything else. */}
          <ReadingSettings palette={palette} onPaletteChange={setPalette} size={textSize} onSizeChange={setTextSize} />
        </div>
        {planOpen && <div className="max-h-[60dvh] overflow-y-auto border-t border-line-soft px-4 py-4 lg:hidden">{plan}</div>}
        {reminder && (
          <div role="alert" className="border-t border-gold-400/40 bg-gold-400/10">
            <p className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm text-t1">
              <Bell className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden />
              <span className="flex-1">Il te reste {reminder} minutes.{missing.length > 0 && ` ${missing.length} question${missing.length > 1 ? 's' : ''} sans réponse.`}</span>
              <button type="button" onClick={() => setReminder(null)} aria-label="Fermer le rappel" className="rounded p-1 text-t3 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
            </p>
          </div>
        )}
      </header>

      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="hidden max-h-[calc(100dvh-7rem)] overflow-y-auto lg:sticky lg:top-24 lg:block">{plan}</div>
        <main className="reading-text mx-auto w-full min-w-0 max-w-[46rem] space-y-12">
          {steps.map((step, index) => (
            <section key={index} aria-labelledby={`step-title-${index}`} className="space-y-8">
              <h2 id={`step-title-${index}`} className="border-b border-line pb-2 font-display text-2xl font-bold tracking-tight text-t1">{index + 1}. {step.title}</h2>
              {step.blocks.map((block) => {
                const number = numbers.get(block.id);
                const recall = block.type === 'RECALL';
                return (
                  <article key={block.id} id={anchor(block.id)} className="scroll-mt-28 space-y-4">
                    {number !== undefined && (
                      <div className="flex items-center justify-between gap-3">
                        <p className="label">Question {number}{block.points > 0 && ` · ${block.points} point${block.points > 1 ? 's' : ''}`}</p>
                        <button type="button" onClick={() => toggleFlag(block.id)} aria-pressed={flagged.has(block.id)}
                          className={`inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs font-medium ${flagged.has(block.id) ? 'bg-tone-warning/15 text-tone-warning' : 'text-t3 hover:text-t1'}`}>
                          <Flag className="h-3.5 w-3.5" aria-hidden />{flagged.has(block.id) ? 'À revoir' : 'Marquer à revoir'}
                        </button>
                      </div>
                    )}
                    {recall ? (
                      <aside className={`rounded-r-lg border-l-[3px] p-4 ${CALLOUTS.reminder.frame}`}>
                        <p className={`label mb-2 ${CALLOUTS.reminder.ink}`}>{CALLOUTS.reminder.label}</p>
                        <RichText value={block.prompt} resolveImage={resolveImage} />
                      </aside>
                    ) : <RichText value={block.prompt} resolveImage={resolveImage} />}
                    {block.type === 'FILE' && <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-t3">Le fichier à télécharger apparaîtra ici pendant l’examen.</p>}
                    {number !== undefined && !over && (
                      <AnswerField block={block} answer={answers[block.id]} onChange={(answer) => setAnswers((current) => ({ ...current, [block.id]: answer }))} />
                    )}
                  </article>
                );
              })}
            </section>
          ))}
          <div className="border-t border-line pt-6 text-center"><button type="button" className="btn-primary" onClick={() => setFinishing(true)}>Terminer l’examen</button></div>
        </main>
      </div>

      <Dialog open={finishing || over} onOpenChange={(open) => { if (!over) setFinishing(open); }}>
        <DialogContent data-palette={palette}>
          <DialogTitle className="font-display text-xl font-semibold text-t1">{over ? 'Le temps est écoulé' : 'Terminer l’examen ?'}</DialogTitle>
          <DialogDescription className="text-sm text-t3">
            {over ? 'Pendant un vrai examen, les réponses saisies sont envoyées automatiquement.' : 'Une fois envoyées, les réponses ne peuvent plus être modifiées.'}
          </DialogDescription>
          {[['Sans réponse', missing], ['À revoir', toReview]].map(([label, list]) => (list as typeof questions).length > 0 && (
            <div key={label as string}>
              <p className="text-sm font-semibold text-t1">{label as string}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(list as typeof questions).map((block) => (
                  <button key={block.id} type="button" disabled={over} onClick={() => { setFinishing(false); window.setTimeout(() => goTo(block.id), 250); }}
                    className="min-h-9 rounded border border-line px-3 font-mono text-xs text-t2 hover:text-t1">Question {numbers.get(block.id)}</button>
                ))}
              </div>
            </div>
          ))}
          {!over && missing.length === 0 && toReview.length === 0 && <p className="text-sm text-t2">Toutes les questions ont une réponse.</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {!over && <button type="button" className="btn-secondary" onClick={() => setFinishing(false)}>Continuer</button>}
            <button type="button" className="btn-primary" onClick={onFinish}>Quitter l’aperçu</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
