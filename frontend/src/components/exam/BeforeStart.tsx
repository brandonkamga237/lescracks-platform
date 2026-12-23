import { useState } from 'react';

import RichText from '@/components/editor/RichText';
import ExamCover from '@/components/exam/ExamCover';
import ExamPath from '@/components/exam/ExamPath';
import HowItGoes from '@/components/exam/HowItGoes';
import { Button } from '@/components/ui/button';
import { ArrowRight, BadgeCheck, Check, Clock, Copy, ListTodo, Medal, Target, type IconType } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import type { ExamOutline, ExamPresentation, ExamRules } from '@/services/types';

interface BeforeStartProps {
  title: string;
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamOutline[];
  resolveImage: (src: string) => string;
  /** What the action says; without an action the page only informs. */
  action?: { label: string; onClick: () => void };
}

const HEADING = 'font-display text-xl font-bold tracking-tight text-t1 sm:text-2xl';

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line-soft pt-8">
      <div>
        <h2 className={HEADING}>{title}</h2>
        {hint && <p className="mt-1 text-sm text-t3">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function SetupCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(command).then(() => setCopied(true)).catch(() => undefined);
  return (
    <div className="overflow-hidden rounded-card border border-line bg-noir-900">
      <div className="flex items-center justify-between gap-3 border-b border-line-soft py-1 pl-4 pr-1">
        <span className="label">À lancer avant de commencer</span>
        <button type="button" onClick={copy} className="inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-xs font-medium text-t3 hover:text-t1">
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}{copied ? 'Copié' : 'Copier'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-t1">{command}</pre>
    </div>
  );
}

/** What announces an exam, and everything a candidate must know before the clock starts. */
export default function BeforeStart({ title, presentation, rules, steps, resolveImage, action }: BeforeStartProps) {
  const skills = presentation.skills.filter((skill) => skill.trim());
  const questions = steps.reduce((sum, step) => sum + step.questions, 0);
  const facts: Array<[IconType, string]> = [
    [Clock, durationLabel(rules.durationMinutes)],
    [ListTodo, `${questions} question${questions > 1 ? 's' : ''}`],
    [Target, `${steps.reduce((sum, step) => sum + step.points, 0)} points`],
    [Medal, 'Certificat valable 3 ans'],
  ];
  const text = (value: string) => <RichText value={value} resolveImage={resolveImage} />;
  // Twice on a long page: the second one stays quiet, so only one reads as the action.
  const start = (variant: 'primary' | 'secondary') => action && (
    <Button variant={variant} size="lg" className="max-sm:w-full" onClick={action.onClick}>
      {action.label}<ArrowRight className="h-4 w-4" aria-hidden />
    </Button>
  );

  return (
    <div className="space-y-8">
      <header className="relative isolate overflow-hidden rounded-card bg-ink">
        <ExamCover src={presentation.cover} className="absolute inset-0 -z-10" />
        {/* The veil keeps the title readable over any picture. */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/10" />
        <div className="flex min-h-[20rem] flex-col items-start justify-end gap-4 p-5 pt-24 sm:min-h-[24rem] sm:p-9">
          <p className="rounded-full bg-gold-400 px-3 py-1 text-xs font-semibold text-black">Examen avec certificat</p>
          <h1 className="max-w-3xl text-balance font-display text-3xl font-bold leading-tight tracking-tight text-white [overflow-wrap:anywhere] sm:text-5xl">{title}</h1>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
            {facts.map(([Icon, label]) => <li key={label} className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-gold-400" aria-hidden />{label}</li>)}
          </ul>
        </div>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="reading-text min-w-0 space-y-8">
          {presentation.summary.trim() && <div className="text-t1">{text(presentation.summary)}</div>}
          {start('primary')}

          {skills.length > 0 && (
            <Section title="Ce que tu vas prouver" hint="Ces phrases apparaîtront telles quelles sur ton certificat.">
              <ul className="grid gap-3 sm:grid-cols-2">
                {skills.map((skill) => (
                  <li key={skill} className="flex gap-3 rounded-card border border-line-soft bg-card p-4 text-sm leading-relaxed text-t1">
                    <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{skill}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Ton parcours">
            <ExamPath steps={steps} />
          </Section>

          {(presentation.prerequisites.trim() || presentation.references.trim()) && (
            <Section title="Avant de venir">
              {presentation.prerequisites.trim() && <div><h3 className="mb-2 font-semibold text-t1">Ce que tu dois déjà savoir</h3>{text(presentation.prerequisites)}</div>}
              {presentation.references.trim() && <div><h3 className="mb-2 font-semibold text-t1">Ce qu’on te conseille de relire</h3>{text(presentation.references)}</div>}
            </Section>
          )}

          {(presentation.environment.trim() || presentation.setupCheck.trim()) && (
            <Section title="Prépare ton poste">
              {presentation.environment.trim() && text(presentation.environment)}
              {presentation.setupCheck.trim() && <SetupCommand command={presentation.setupCheck} />}
            </Section>
          )}

          <Section title="Comment ça se passe">
            <HowItGoes rules={rules} steps={steps} />
          </Section>

          <Section title="Un examen parmi d’autres">
            <p className="text-t2">Chaque examen vise un objectif précis, et il en existe dans plusieurs domaines : choisis celui de la catégorie qui t’intéresse.</p>
          </Section>

          {action && (
            <div className="flex flex-col items-start gap-3 rounded-card border border-gold-400/40 bg-gold-400/10 p-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-lg font-semibold text-t1">Prends le temps de bien lire chaque consigne, puis lance-toi quand tu te sens prêt.</p>
              {start('secondary')}
            </div>
          )}
        </div>

        <aside aria-label="Ce que tu obtiens" className="rounded-card border border-line-soft bg-card p-5 lg:sticky lg:top-6">
          <p className="label">Ce que tu obtiens</p>
          {/* A sketch of the certificate, not the real one: it shows what is at stake. */}
          <div className="mt-3 rounded-lg border-4 border-double border-gold-400/60 px-4 py-6 text-center">
            <Medal className="mx-auto h-8 w-8 text-gold-ink" aria-hidden />
            <p className="label mt-3">Certificat LesCracks</p>
            <p className="mt-2 font-display text-base font-bold leading-snug text-t1 [overflow-wrap:anywhere]">{title}</p>
            <p className="mt-3 border-b border-line pb-1 text-sm italic text-t3">Ton nom ici</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-gold-ink">Réussi</p>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-t2">
            {['Ton certificat a son propre lien et son code : un recruteur, un proche ou un ami peut l’ouvrir pour vérifier qu’il est authentique et lire les preuves, c’est-à-dire ce que tu as trouvé, ce que tu as raté et les remarques du correcteur.', `Il porte la mention « avec distinction » à partir de ${rules.distinctionPercent}\u00a0%, tu peux le partager et il s’ajoute à ton profil.`].map((line) => (
              <li key={line} className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden />{line}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
