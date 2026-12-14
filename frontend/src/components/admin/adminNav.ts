import { BookOpen, CalendarDays, Globe2, LayoutDashboard, Mail, Settings2, Users, type IconType } from '@/components/icons';

export interface AdminTab {
  /** Relative to the section; empty for the one the section opens on. */
  path: string;
  label: string;
  /** Set while the sub-section is still to be built: the question it will answer. */
  question?: string;
}

export interface AdminNavSection {
  to: string;
  label: string;
  /** For the phone bar, where the full label does not fit. */
  short?: string;
  icon: IconType;
  tabs: AdminTab[];
}

/** The back office, by subject: seven sections, each with its own specialised views. */
export const ADMIN_SECTIONS: AdminNavSection[] = [
  { to: '/admin', label: 'Tableau de bord', short: 'Tableau', icon: LayoutDashboard, tabs: [] },
  { to: '/admin/croissance', label: 'Croissance', icon: Globe2, tabs: [
    { path: '', label: 'Acquisition' },
    { path: 'activation', label: 'Activation', question: 'Les nouveaux membres confirment-ils leur compte, répondent-ils aux questions et lisent-ils un premier article ?' },
    { path: 'retention', label: 'Rétention', question: 'Combien de membres reviennent après 7, 30 et 60 jours ?' },
    { path: 'audience', label: 'Audience' },
  ] },
  { to: '/admin/contenus', label: 'Contenus', icon: BookOpen, tabs: [
    { path: '', label: 'Articles' },
    { path: 'tutoriels', label: 'Tutoriels' },
    { path: 'performance', label: 'Performance', question: 'Quels contenus sont vraiment lus jusqu’au bout, même avec peu de lecteurs ?' },
    { path: 'opportunites', label: 'Opportunités', question: 'Quels thèmes les membres demandent-ils sans les trouver ?' },
    { path: 'commentaires', label: 'Commentaires' },
  ] },
  { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: CalendarDays, tabs: [
    { path: '', label: 'Agenda' },
    { path: 'participation', label: 'Participation' },
  ] },
  { to: '/admin/membres', label: 'Membres', icon: Users, tabs: [
    { path: '', label: 'Liste' },
    { path: 'segments', label: 'Segments', question: 'Qui est nouveau, actif, régulier, en train de décrocher ou endormi ?' },
    { path: 'portrait', label: 'Portrait' },
    { path: 'badges', label: 'Badges' },
  ] },
  { to: '/admin/diffusion', label: 'Diffusion', icon: Mail, tabs: [
    { path: '', label: 'Newsletter' },
    { path: 'liens', label: 'Liens à partager', question: 'Quel lien copier pour chaque contenu et chaque réseau, et lesquels ramènent du monde ?' },
  ] },
  { to: '/admin/reglages', label: 'Réglages', icon: Settings2, tabs: [
    { path: '', label: 'Thèmes' },
    { path: 'tags', label: 'Tags' },
    { path: 'admins', label: 'Administrateurs' },
    { path: 'donnees', label: 'Qualité des données', question: 'Les mesures arrivent-elles, et les prévisions se sont-elles vérifiées ?' },
  ] },
];

export const tabPath = (section: AdminNavSection, tab: AdminTab) => (tab.path ? `${section.to}/${tab.path}` : section.to);
