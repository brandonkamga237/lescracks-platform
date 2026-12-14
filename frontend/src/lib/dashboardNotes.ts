import type { Dashboard, WeeklyMetric } from '@/services/types';

/** « 2 à 9 », once enough weeks say what usual is. */
export function usualText({ low, high }: WeeklyMetric) {
  return low === null || high === null ? '—' : `${low.toLocaleString('fr-FR')} à ${high.toLocaleString('fr-FR')}`;
}

/** « 42 % », from a share between 0 and 1. */
export const percent = (share: number) => `${Math.round(share * 100)} %`;

export interface DashboardNote {
  text: string;
  to?: string;
  action?: string;
}

/** What deserves a sentence this week: real changes first, then what is waiting on the team. */
export function dashboardNotes(data: Dashboard): DashboardNote[] {
  const notes: DashboardNote[] = [];
  const watched: Array<[string, WeeklyMetric, string]> = [
    ['les membres actifs', data.activeMembers, '/admin/membres'],
    ['les nouveaux membres', data.newMembers, '/admin/croissance'],
    ['les lectures complètes', data.completedReads, '/admin/contenus'],
    ['les consultations d’articles', data.articleViews, '/admin/contenus'],
    ['les nouveaux abonnés', data.newSubscribers, '/admin/diffusion'],
  ];
  for (const [name, metric, to] of watched) {
    if (metric.verdict === 'ABOVE') notes.push({ text: `Vraie hausse sur ${name} cette semaine.`, to, action: 'Voir' });
    if (metric.verdict === 'BELOW') notes.push({ text: `Vraie baisse sur ${name} cette semaine.`, to, action: 'Voir' });
  }
  if (data.upcomingEvents === 0) notes.push({ text: 'Aucun rendez-vous n’est programmé.', to: '/admin/rendez-vous', action: 'En préparer un' });
  if (data.unconfirmedAccounts > 0) {
    const many = data.unconfirmedAccounts > 1;
    notes.push({ text: `${data.unconfirmedAccounts} compte${many ? 's n’ont' : ' n’a'} pas confirmé ${many ? 'leur' : 'son'} adresse.`, to: '/admin/membres', action: 'Voir les membres' });
  }
  if (data.staleDrafts > 0) {
    notes.push({ text: `${data.staleDrafts} brouillon${data.staleDrafts > 1 ? 's' : ''} sans modification depuis deux semaines.`, to: '/admin/contenus', action: 'Reprendre' });
  }
  if (!data.audienceAvailable) notes.push({ text: 'La mesure d’audience ne répond pas : les lectures sont inconnues pour le moment.' });
  return notes;
}
