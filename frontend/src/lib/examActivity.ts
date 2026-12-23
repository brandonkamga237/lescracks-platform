import type { ExamActivity } from '@/services/types';

const some = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** What needs the team's hand on an exam, most urgent first; empty when all is well. */
export function examAlerts(activity: ExamActivity, published: boolean): string[] {
  const alerts: string[] = [];
  if (activity.toGrade > 0) alerts.push(some(activity.toGrade, 'copie à corriger', 'copies à corriger'));
  if (activity.waiting > 0) alerts.push(some(activity.waiting, 'personne attend', 'personnes attendent') + ' une variante');
  if (published && activity.variants > 0 && activity.freeVariants === 0) alerts.push('plus aucune variante libre');
  else if (published && activity.variants > 0 && activity.freeVariants <= 2) alerts.push(`il ne reste que ${some(activity.freeVariants, 'variante libre', 'variantes libres')}`);
  return alerts;
}

/** The figures of an exam in one line, leaving out what is zero. */
export function examFigures(activity: ExamActivity): string {
  const parts: string[] = [];
  if (activity.sitting > 0) parts.push(some(activity.sitting, 'épreuve en cours', 'épreuves en cours'));
  if (activity.open > 0) parts.push(some(activity.open, 'accès ouvert', 'accès ouverts'));
  if (activity.passed + activity.failed > 0) parts.push(`${activity.passed} réussi${activity.passed > 1 ? 's' : ''} sur ${activity.passed + activity.failed}`);
  if (activity.variants > 0) parts.push(`${activity.freeVariants} variante${activity.freeVariants > 1 ? 's' : ''} libre${activity.freeVariants > 1 ? 's' : ''} sur ${activity.variants}`);
  return parts.join(' · ');
}
