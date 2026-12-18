import { Clock, Flag, Mail, Pencil, RotateCcw, Sparkles, Target, type IconType } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import type { ExamRules, ExamStep } from '@/services/types';

interface Point {
  Icon: IconType;
  title: string;
  text: string;
}

/** The rules, told the way someone would tell them before the start. */
export default function HowItGoes({ rules, steps }: { rules: ExamRules; steps: ExamStep[] }) {
  const minimums = steps.filter((step) => step.minimumPoints > 0)
    .map((step) => ` Sur l’étape « ${step.title} », il te faut aussi au moins ${step.minimumPoints} points, quel que soit ton total.`)
    .join('');
  const typed = steps.some((step) => step.blocks.some((block) => block.pasteBlocked));
  const points: Point[] = [
    { Icon: Clock, title: 'Installe-toi au calme', text: `Tu as ${durationLabel(rules.durationMinutes)}. Le chrono part quand tu commences et ne s’arrête plus : choisis un moment où personne ne viendra te déranger.` },
    { Icon: Flag, title: 'Avance dans l’ordre que tu veux', text: 'Une question te résiste ? Marque-la « à revoir », passe à la suite et reviens-y plus tard.' },
    { Icon: Target, title: 'Ce qu’il faut pour réussir', text: `${rules.passPercent}\u00a0% des points. À partir de ${rules.distinctionPercent}\u00a0%, ton certificat porte la mention « avec distinction ».${minimums}` },
    { Icon: Mail, title: 'Le résultat vient après', text: `Rien n’est corrigé pendant que tu travailles. Un correcteur lit ce que tu as rendu, puis tu reçois ton résultat par e-mail sous ${rules.resultDelayDays} jours.` },
    { Icon: RotateCcw, title: 'Raté ? Ce n’est pas fini', text: 'Une deuxième tentative s’ouvre deux semaines après le résultat, avec un autre sujet.' },
    { Icon: Sparkles, title: 'L’IA n’est pas interdite', text: 'Sers-t’en si elle t’aide, mais dis-le : où, et comment. Certaines questions portent sur ce que tu as rendu, et là, seul ce que tu as compris compte.' },
    ...(typed ? [{ Icon: Pencil, title: 'Certaines réponses se tapent', text: 'Sur certaines questions, le collage est désactivé : écris ta réponse avec tes mots.' }] : []),
  ];
  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      {points.map(({ Icon, title, text }) => (
        <li key={title} className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold-400/15 text-gold-ink"><Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden /></span>
          <span className="min-w-0">
            <span className="block font-semibold text-t1">{title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-t3">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
