import type { Dashboard, ExamSummary } from '@/services/types';

export interface InboxLine {
  key: string;
  text: string;
  /** What the thing is about, under the sentence. */
  about?: string;
  to: string;
  action: string;
  /** Someone is waiting for the team; the others can wait. */
  urgent: boolean;
}

const some = (count: number, one: string, many: string) => `${count.toLocaleString('fr-FR')} ${count > 1 ? many : one}`;

/** What waits for a decision, the people first: each line says what, where, and leads straight to it. */
export function inboxLines(exams: ExamSummary[], reportedComments: number, dashboard: Dashboard | null): InboxLine[] {
  const lines: InboxLine[] = [];
  for (const exam of exams) {
    const { toGrade } = exam.activity;
    if (toGrade > 0) lines.push({ key: `grade-${exam.id}`, text: some(toGrade, 'copie à corriger', 'copies à corriger'), about: exam.title, to: `/admin/examens/${exam.id}/copies`, action: 'Corriger', urgent: true });
  }
  for (const exam of exams) {
    const { waiting } = exam.activity;
    // An exam taken offline opens no access: its candidates wait for a decision, not for a variant.
    if (waiting > 0) lines.push({ key: `waiting-${exam.id}`, text: some(waiting, 'candidat attend son accès', 'candidats attendent leur accès'), about: exam.title, to: `/admin/examens/${exam.id}/candidats`, action: 'Décider', urgent: true });
  }
  if (reportedComments > 0) lines.push({ key: 'comments', text: some(reportedComments, 'commentaire signalé', 'commentaires signalés'), to: '/admin/commentaires', action: 'Relire', urgent: true });
  for (const exam of exams) {
    const { variants, freeVariants } = exam.activity;
    if (exam.publishedNumber !== null && !exam.retired && variants > 0 && freeVariants <= 2) {
      lines.push({ key: `variants-${exam.id}`, text: freeVariants === 0 ? 'Plus aucune variante libre' : `Plus que ${some(freeVariants, 'variante libre', 'variantes libres')}`, about: exam.title, to: `/admin/examens/${exam.id}/variantes`, action: 'En ajouter', urgent: freeVariants === 0 });
    }
  }
  if (!dashboard) return lines;
  if (dashboard.staleDrafts > 0) lines.push({ key: 'drafts', text: `${some(dashboard.staleDrafts, 'brouillon d’article n’a', 'brouillons d’articles n’ont')} pas bougé depuis deux semaines`, to: '/admin/articles?etat=DRAFT', action: 'Reprendre', urgent: false });
  if (dashboard.unconfirmedAccounts > 0) lines.push({ key: 'accounts', text: `${some(dashboard.unconfirmedAccounts, 'membre n’a pas confirmé son', 'membres n’ont pas confirmé leur')} adresse`, to: '/admin/membres?adresse=non', action: 'Voir', urgent: false });
  if (dashboard.upcomingEvents === 0) lines.push({ key: 'events', text: 'Aucun rendez-vous n’est programmé', to: '/admin/rendez-vous?nouveau=1', action: 'En créer un', urgent: false });
  return lines;
}

/** How many copies and candidates wait, all exams together. */
export const examsWaiting = (exams: ExamSummary[]) => exams.reduce((sum, exam) => sum + exam.activity.toGrade + exam.activity.waiting, 0);
