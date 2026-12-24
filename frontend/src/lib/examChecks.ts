import { BLOCK_KINDS, stepPoints, totalPoints } from '@/lib/exam';
import type { ExamBlock, ExamPresentation, ExamRules, ExamStep } from '@/services/types';

/** What keeps a block from being published, in a few words; null when it is complete. The server has the last word. */
export function blockProblem(block: ExamBlock): string | null {
  const kind = BLOCK_KINDS[block.type];
  if (!block.prompt.trim()) return 'Énoncé vide';
  if (kind.scored && block.type !== 'TEXT' && block.points === 0) return 'Sans points';
  if ((block.type === 'QUIZ' || block.type === 'ORDER') && block.options.some((option) => !option.trim())) return 'Proposition vide';
  if ((block.type === 'QUIZ' || block.type === 'SPOT' || block.type === 'ORDER') && block.options.length < 2) return 'Il faut deux propositions';
  if ((block.type === 'QUIZ' || block.type === 'SPOT') && block.correct.length === 0) return 'Bonne réponse à indiquer';
  if (block.type === 'SHORT' && !block.answerKey.trim()) return 'Clé de réponse à donner';
  return null;
}

/** What keeps a step from being published. */
export function stepProblem(step: ExamStep): string | null {
  if (!step.title.trim()) return 'Sans titre';
  if (step.blocks.length === 0) return 'Vide';
  const incomplete = step.blocks.filter((block) => blockProblem(block) !== null).length;
  if (incomplete > 0) return `${incomplete} bloc${incomplete > 1 ? 's' : ''} à compléter`;
  if (step.minimumPoints > stepPoints(step)) return 'Minimum trop haut';
  return null;
}

export function questionsProblem(steps: ExamStep[]): string | null {
  if (steps.length === 0) return 'Aucune étape';
  const index = steps.findIndex((step) => stepProblem(step) !== null);
  if (index >= 0) return `Étape ${index + 1} : ${stepProblem(steps[index])!.toLocaleLowerCase('fr')}`;
  return totalPoints(steps) === 0 ? 'Aucun point' : null;
}

export function presentationProblem(presentation: ExamPresentation): string | null {
  if (!presentation.summary.trim()) return 'Résumé à écrire';
  return presentation.skills.some((skill) => skill.trim()) ? null : 'Compétences à lister';
}

export function rulesProblem(rules: ExamRules): string | null {
  if (rules.durationMinutes < 15 || rules.durationMinutes > 720) return 'Durée entre 15 min et 12 h';
  if (rules.passPercent < 1 || rules.passPercent > 100) return 'Seuil entre 1 et 100 %';
  if (rules.distinctionPercent < rules.passPercent || rules.distinctionPercent > 100) return 'Distinction entre le seuil et 100 %';
  if (rules.resultDelayDays < 1 || rules.resultDelayDays > 60) return 'Résultat entre 1 et 60 jours';
  return null;
}

/** Whether each candidate needs something of their own: a file to work on or an answer that changes. */
export const needsVariants = (steps: ExamStep[]) => steps.some((step) => step.blocks.some((block) => block.type === 'FILE' || block.type === 'SHORT'));

/** « 3 h », « 1 h 30 », « 45 min ». */
export function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}
