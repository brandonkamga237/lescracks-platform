import { Clock, Flag, Mail, Pencil, RotateCcw, Sparkles, Target, type IconType } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import type { ExamOutline, ExamRules } from '@/services/types';

interface Point {
  Icon: IconType;
  title: string;
  text: string;
}

/** The rules, told the way someone would tell them before the start. */
export default function HowItGoes({ rules, steps }: { rules: ExamRules; steps: ExamOutline[] }) {
  const minimums = steps.filter((step) => step.minimumPoints > 0)
    .map((step) => ` Sur l’étape « ${step.title} », il te faut aussi au moins ${step.minimumPoints} points, quel que soit ton total.`)
    .join('');
  const typed = steps.some((step) => step.typed);
  const points: Point[] = [
    { Icon: Clock, title: 'Installe-toi au calme', text: `Tu disposes de ${durationLabel(rules.durationMinutes)} et le chrono part dès que tu commences, sans jamais s’arrêter, alors choisis un moment où personne ne viendra te déranger.` },
    { Icon: Flag, title: 'Avance dans l’ordre que tu veux', text: 'Quand une question te résiste, marque-la « à revoir » et passe à la suivante : tu pourras y revenir plus tard.' },
    { Icon: Target, title: 'Ce qu’il faut pour réussir', text: `Il faut obtenir ${rules.passPercent}\u00a0% des points pour réussir, et ton certificat porte la mention « avec distinction » à partir de ${rules.distinctionPercent}\u00a0%.${minimums}` },
    { Icon: Mail, title: 'Le résultat vient après', text: `Rien n’est corrigé pendant que tu travailles : un correcteur lit ensuite ce que tu as rendu et tu reçois ton résultat par e-mail sous ${rules.resultDelayDays} jours.` },
    { Icon: RotateCcw, title: 'Raté ? Ce n’est pas fini', text: 'Si tu échoues, une deuxième tentative s’ouvre deux semaines après le résultat, avec un autre sujet.' },
    { Icon: Sparkles, title: 'L’IA n’est pas interdite', text: 'Tu peux t’aider d’une IA si elle t’est utile, à condition de dire où et comment, car certaines questions portent sur ce que tu as rendu et c’est alors ce que tu as compris qui compte.' },
    ...(typed ? [{ Icon: Pencil, title: 'Certaines réponses se tapent', text: 'Le collage est désactivé sur certaines questions, tu y écris donc ta réponse avec tes propres mots.' }] : []),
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
