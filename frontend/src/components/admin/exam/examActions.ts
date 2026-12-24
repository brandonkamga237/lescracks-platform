import type { ExamActivity } from '@/services/types';

const some = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** What deleting an exam takes along, said before it happens. */
export function deletionText(title: string, activity: ExamActivity | undefined): string {
  const lost: string[] = [];
  if (activity) {
    const copies = activity.toGrade + activity.passed + activity.failed;
    const people = activity.waiting + activity.open + activity.sitting;
    if (activity.variants > 0) lost.push(some(activity.variants, 'variante', 'variantes'));
    if (people > 0) lost.push(some(people, 'inscription', 'inscriptions'));
    if (copies > 0) lost.push(some(copies, 'copie rendue', 'copies rendues'));
  }
  const along = lost.length > 0 ? ` avec ${lost.length > 1 ? `${lost.slice(0, -1).join(', ')} et ${lost[lost.length - 1]}` : lost[0]}` : '';
  return `« ${title} » sera supprimé${along}. C’est définitif. Les certificats déjà délivrés restent valables.`;
}

/** Whether someone other than the team would lose something: the title has to be typed. */
export const hasCandidates = (activity: ExamActivity | undefined) =>
  Boolean(activity && activity.waiting + activity.open + activity.sitting + activity.toGrade + activity.passed + activity.failed > 0);
