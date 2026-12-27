import { Award, BookOpen, BookStack, CalendarDays, Gift, GraduationCap, LayoutDashboard, Link2, Mail, MessageCircle, Shield, Star, Tags, Target, Users, type IconType } from '@/components/icons';

export interface AdminNavEntry {
  to: string;
  label: string;
  icon: IconType;
}

export interface AdminNavGroup {
  /** Absent for the entry every other one comes back to. */
  label?: string;
  entries: AdminNavEntry[];
}

/** The back office in one glance: every page is an entry, grouped by what one comes to do. */
export const ADMIN_NAV: AdminNavGroup[] = [
  { entries: [{ to: '/admin', label: 'Accueil', icon: LayoutDashboard }] },
  { label: 'Contenus', entries: [
    { to: '/admin/articles', label: 'Articles', icon: BookOpen },
    { to: '/admin/cours', label: 'Cours', icon: BookStack },
    { to: '/admin/examens', label: 'Examens', icon: GraduationCap },
    { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: CalendarDays },
    { to: '/admin/surprise', label: 'Surprise de Noël', icon: Gift },
  ] },
  { label: 'Communauté', entries: [
    { to: '/admin/membres', label: 'Membres', icon: Users },
    { to: '/admin/commentaires', label: 'Commentaires', icon: MessageCircle },
    { to: '/admin/avis', label: 'Avis sur les cours', icon: Star },
    { to: '/admin/badges', label: 'Badges', icon: Award },
    { to: '/admin/newsletter', label: 'Newsletter', icon: Mail },
  ] },
  { label: 'Pilotage', entries: [
    { to: '/admin/statistiques', label: 'Statistiques', icon: Target },
    { to: '/admin/liens', label: 'Liens à partager', icon: Link2 },
    { to: '/admin/themes', label: 'Thèmes et tags', icon: Tags },
    { to: '/admin/administrateurs', label: 'Administrateurs', icon: Shield },
  ] },
];

const ENTRIES = ADMIN_NAV.flatMap((group) => group.entries);

/** The entry a page belongs to: the deepest address that contains it. */
export function currentEntry(pathname: string): AdminNavEntry {
  return ENTRIES.find((entry) => entry.to !== '/admin' && (pathname === entry.to || pathname.startsWith(`${entry.to}/`))) ?? ENTRIES[0];
}
