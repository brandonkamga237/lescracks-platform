export interface SpaceParent {
  to: string;
  label: string;
}

const SECTIONS: Record<string, string> = { blog: 'Blog', 'rendez-vous': 'Rendez-vous', cours: 'Cours', examens: 'Examens' };

/**
 * Where a phone's back button leads from a page deeper than a tab: the list it belongs to, or the
 * course for one of its lessons. Absent on a tab itself, where the logo is enough.
 */
export function spaceParent(pathname: string): SpaceParent | null {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] === 'profil' && parts.length > 1) return { to: '/profil', label: 'Profil' };
  const section = SECTIONS[parts[0] ?? ''];
  if (!section || parts.length < 2) return null;
  if (parts[0] === 'cours' && parts.length > 2) return { to: `/cours/${parts[1]}`, label: 'Le cours' };
  if (parts[0] === 'examens' && parts[2] === 'epreuve') return { to: `/examens/${parts[1]}`, label: 'L’examen' };
  return { to: `/${parts[0]}`, label: section };
}
