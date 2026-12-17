import RichText from '@/components/editor/RichText';
import type { ExamPresentation, ExamRules, ExamStep } from '@/services/types';

interface BeforeStartProps {
  title: string;
  presentation: ExamPresentation;
  rules: ExamRules;
  steps: ExamStep[];
  resolveImage: (src: string) => string;
  onStart: () => void;
}

function durationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} minutes`;
  return `${hours} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}

/** Everything a candidate must know before the clock starts: nothing of it is repeated during the exam. */
export default function BeforeStart({ title, presentation, rules, steps, resolveImage, onStart }: BeforeStartProps) {
  const minimums = steps.filter((step) => step.minimumPoints > 0);
  const typed = steps.some((step) => step.blocks.some((block) => block.pasteBlocked));
  const section = (heading: string, text: string) => text.trim() && (
    <section className="space-y-2">
      <h2 className="font-display text-xl font-semibold text-t1">{heading}</h2>
      <RichText value={text} resolveImage={resolveImage} />
    </section>
  );

  return (
    <div className="reading-text space-y-8">
      <header>
        <p className="label">Avant de commencer</p>
        <h1 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-t1 sm:text-4xl">{title}</h1>
      </header>
      {presentation.summary.trim() && <RichText value={presentation.summary} resolveImage={resolveImage} />}
      {presentation.skills.some((skill) => skill.trim()) && (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-t1">Ce que l’examen vérifie</h2>
          <ul className="list-disc space-y-1 pl-6 text-t2">{presentation.skills.filter((skill) => skill.trim()).map((skill) => <li key={skill}>{skill}</li>)}</ul>
        </section>
      )}
      {section('Prérequis', presentation.prerequisites)}
      {section('À lire avant', presentation.references)}
      {section('Ton environnement de travail', presentation.environment)}
      {presentation.setupCheck.trim() && (
        <section className="space-y-2">
          <h2 className="font-display text-xl font-semibold text-t1">Vérifie ton poste</h2>
          <pre className="overflow-x-auto rounded-lg border border-line-soft bg-noir-900 p-4 font-mono text-sm text-t1">{presentation.setupCheck}</pre>
        </section>
      )}
      <section className="space-y-2 rounded-card border border-line bg-noir-800 p-5">
        <h2 className="font-display text-xl font-semibold text-t1">Les règles</h2>
        <ul className="list-disc space-y-1.5 pl-6 text-t2">
          <li>Durée : <strong className="text-t1">{durationLabel(rules.durationMinutes)}</strong>. Le temps ne s’arrête pas une fois l’examen commencé.</li>
          <li>Deux tentatives sont possibles.</li>
          <li>Réussite à partir de {rules.passPercent} % des points, avec distinction au-delà de {rules.distinctionPercent} %.</li>
          {minimums.map((step) => <li key={step.title}>Étape « {step.title} » : au moins {step.minimumPoints} points.</li>)}
          <li>Aucune réponse n’est corrigée pendant l’examen. Le résultat arrive par e-mail sous {rules.resultDelayDays} jours.</li>
          <li>L’usage d’une IA est à déclarer.</li>
          {typed && <li>Certaines réponses se saisissent au clavier : le collage y est désactivé.</li>}
        </ul>
      </section>
      <button type="button" className="btn-primary" onClick={onStart}>Commencer l’aperçu</button>
    </div>
  );
}
