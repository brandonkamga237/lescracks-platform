import { CalendarDays, GraduationCap, LayoutDashboard, Lock, Medal, Newspaper, User, type IconType } from '@/components/icons';

import { SPACES } from '@/config/site';

export interface SpaceTab {
  label: string;
  /** What the phone's bar prints when the full label does not fit under its icon. */
  short?: string;
  to: string;
  Icon: IconType;
  soon?: boolean;
}

export interface TabGroup {
  /** Absent for a group that needs no heading: the dashboard alone. */
  title?: string;
  tabs: SpaceTab[];
}

const ICON_OF: Record<string, IconType> = { '/blog': Newspaper, '/rendez-vous': CalendarDays, '/cours': GraduationCap, '/examens': Medal };

const DASHBOARD: SpaceTab = { label: 'Tableau de bord', short: 'Accueil', to: '/', Icon: LayoutDashboard };

/** The platform's spaces, in the order every menu shows them. */
const EXPLORE: SpaceTab[] = SPACES.map((space) => ({ label: space.label, to: space.to, Icon: ICON_OF[space.to] ?? Newspaper, soon: space.soon }));

const ACCOUNT: SpaceTab[] = [
  { label: 'Profil', to: '/profil', Icon: User },
  { label: 'Sécurité', to: '/profil/securite', Icon: Lock },
];

/** The sidebar: a member gets their dashboard and their account around the spaces; a visitor only the spaces. */
export const sidebarGroups = (member: boolean): TabGroup[] => (member
  ? [{ tabs: [DASHBOARD] }, { title: 'Explorer', tabs: EXPLORE }, { title: 'Mon compte', tabs: ACCOUNT }]
  : [{ title: 'Explorer', tabs: EXPLORE }]);

/** A space that is still empty does not take a place under the thumb: the footer leads to it. */
export const upcomingTabs: SpaceTab[] = EXPLORE.filter((tab) => tab.soon);

/** The phone's bottom bar: the dashboard and the open spaces, the account sits on top. */
export const tabBarTabs = (member: boolean): SpaceTab[] => {
  const open = EXPLORE.filter((tab) => !tab.soon);
  return member ? [DASHBOARD, ...open] : open;
};

/** The dashboard and the profile only on their own address, a space with all its sub-pages. */
export function isTabActive(tab: SpaceTab, pathname: string): boolean {
  if (tab.to === '/' || tab.to === '/profil') return pathname === tab.to;
  return pathname === tab.to || pathname.startsWith(`${tab.to}/`);
}
