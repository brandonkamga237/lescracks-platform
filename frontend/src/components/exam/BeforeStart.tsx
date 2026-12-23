import { useState, type ReactNode } from 'react';

import RichText from '@/components/editor/RichText';
import ExamCover from '@/components/exam/ExamCover';
import ExamPath from '@/components/exam/ExamPath';
import HowItGoes from '@/components/exam/HowItGoes';
import DetailLayout from '@/components/layout/DetailLayout';
import { FactList, type Fact } from '@/components/ui/fact-list';
import { BadgeCheck, Check, Clock, Copy, ListTodo, Medal, Target } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import type { ExamOutline, ExamPresentation, ExamRules } from '@/services/types';

interface BeforeStartProps {
  title: string;
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamOutline[];
  resolveImage: (src: string) => string;
  /** How to begin: the reader's own access, or the button of the preview. */
  access: ReactNode;
}

const HEADING = 'font-display text-lg font-semibold tracking-tight text-t1 sm:text-xl';

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line-soft pt-6">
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
      <pre className="whitespace-pre-wrap p-4 font-mono [overflow-wrap:anywhere] text-sm leading-relaxed text-t1">{command}</pre>
    </div>
  );
}

/** What announces an exam, and everything a candidate must know before the clock starts. */
export default function BeforeStart({ title, presentation, rules, steps, resolveImage, access }: BeforeStartProps) {
  const skills = presentation.skills.filter((skill) => skill.trim());
  const questions = steps.reduce((sum, step) => sum + step.questions, 0);
  const facts: Fact[] = [
    { Icon: Clock, label: 'Durée', value: durationLabel(rules.durationMinutes) },
    { Icon: ListTodo, label: 'Questions', value: `${questions} question${questions > 1 ? 's' : ''}, ${steps.reduce((sum, step) => sum + step.points, 0)} points` },
    { Icon: Target, label: 'Réussite', value: `Réussite à ${rules.passPercent}\u00a0%` },
    { Icon: Medal, label: 'Certificat', value: 'Certificat valable 3 ans' },
  ];
  const text = (value: string) => <RichText value={value} resolveImage={resolveImage} />;

  return (
    <DetailLayout asideLabel="Passer cet examen"
      header={(
        <div className="relative isolate overflow-hidden rounded-card bg-ink">
          <ExamCover src={presentation.cover} className="absolute inset-0 -z-10" />
          {/* The veil keeps the title readable over any picture. */}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/75 to-ink/10" />
          <div className="flex min-h-[13rem] flex-col items-start justify-end gap-3 p-5 pt-20 sm:min-h-[18rem] sm:p-7">
            <p className="rounded-full bg-gold-400 px-2.5 py-0.5 text-xs font-semibold text-black">Examen avec certificat</p>
            <h1 className="max-w-3xl text-balance text-2xl font-semibold leading-tight tracking-tight text-white [overflow-wrap:anywhere] sm:text-4xl">{title}</h1>
          </div>
        </div>
      )}
      aside={(
        <div className="space-y-5 p-5">
          <FactList facts={facts} />
          <div className="border-t border-line-soft pt-5">{access}</div>
        </div>
      )}>
        <div className="reading-text min-w-0 space-y-7">
          {presentation.summary.trim() && <div className="text-t1">{text(presentation.summary)}</div>}

          {skills.length > 0 && (
            <Section title="Ce que tu vas prouver" hint="Ces phrases apparaîtront telles quelles sur ton certificat.">
              <ul className="space-y-3">
                {skills.map((skill) => (
                  <li key={skill} className="flex gap-3 text-sm leading-relaxed text-t1">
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

          <Section title="Ce que tu obtiens">
            <div className="grid items-center gap-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
              {/* A sketch of the certificate, not the real one: it shows what is at stake. */}
              <div aria-hidden="true" className="rounded-lg border-4 border-double border-gold-400/60 px-4 py-5 text-center">
                <Medal className="mx-auto h-7 w-7 text-gold-ink" />
                <p className="mt-2 text-xs text-t3">Certificat LesCracks</p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-t1 [overflow-wrap:anywhere]">{title}</p>
                <p className="mt-3 border-b border-line pb-1 text-sm italic text-t3">Ton nom ici</p>
              </div>
              <ul className="space-y-2.5 text-sm leading-relaxed text-t2">
                {['Un certificat avec son propre lien, que n’importe qui peut ouvrir pour vérifier qu’il est authentique.', 'Les preuves qui vont avec : ce que tu as trouvé, ce que tu as raté et les remarques du correcteur.', `La mention « avec distinction » à partir de ${rules.distinctionPercent}\u00a0% des points.`].map((line) => (
                  <li key={line} className="flex gap-2.5"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden />{line}</li>
                ))}
              </ul>
            </div>
          </Section>
        </div>
    </DetailLayout>
  );
}
