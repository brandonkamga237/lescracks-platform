import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import MemberAvatar from '@/components/space/MemberAvatar';
import { isTabActive, tabBarTabs } from '@/components/space/spaceTabs';
import { useSession } from '@/hooks/useSession';
import { useTyping } from '@/hooks/useTyping';
import { spaceParent } from '@/lib/spaceParent';
import { cn } from '@/lib/utils';

/** The space on a phone: the logo on top, with the account or the way in. */
export function SpaceTopBar({ member }: { member: boolean }) {
  const { pathname, search } = useLocation();
  const { name, user, isAdmin } = useSession();
  const parent = spaceParent(pathname);
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line-soft bg-page/90 px-4 backdrop-blur-xl lg:hidden">
      {/* Deeper than a tab, the thumb needs a way back more than a logo: the logo returns on every tab. */}
      {parent
        ? <Link to={parent.to} className="-ml-2 flex min-h-11 items-center gap-1 rounded-full pl-1 pr-3 text-sm font-medium text-t2 transition-colors active:text-t1"><ChevronLeft className="h-5 w-5" aria-hidden="true" />{parent.label}</Link>
        : <Link to="/" aria-label={member ? 'LesCracks, mon espace' : 'LesCracks, accueil'} className="flex min-h-11 items-center"><LesCracksLogo height={30} className="w-auto" /></Link>}
      {isAdmin
        ? <Link to="/admin" className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-gold-ink">Administration</Link>
        : member
        ? <Link to="/profil" aria-label="Mon compte" className="flex min-h-11 min-w-11 items-center justify-end"><MemberAvatar name={name} avatarUrl={user?.avatarUrl} className="h-8 w-8" /></Link>
        : <Link to={`/connexion?retour=${encodeURIComponent(`${pathname}${search}`)}`} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-gold-ink">Se connecter</Link>}
    </header>
  );
}

/** The platform's tabs under the thumb. Colour change only: a bar touched all day should not move. */
export default function SpaceTabBar({ member }: { member: boolean }) {
  const { pathname } = useLocation();
  const tabs = tabBarTabs(member);
  const typing = useTyping();
  if (typing) return null;
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-page/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="grid auto-cols-fr grid-flow-col">
        {tabs.map((tab) => {
          const active = isTabActive(tab, pathname);
          return (
            <li key={tab.to}>
              <Link to={tab.to} aria-current={active ? 'page' : undefined} onClick={() => { if (pathname === tab.to) window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }} className={cn('group flex min-h-16 flex-col items-center gap-0.5 px-1 pb-1 pt-1.5 text-center text-[11px] font-medium leading-tight transition-colors active:scale-95 motion-reduce:active:scale-100', active ? 'text-t1' : 'text-t4')}>
                {/* The active tab sits on a pill: a phone user finds where they are without reading the labels. */}
                <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors duration-200', active ? 'bg-gold-400/15' : 'group-hover:bg-tint/[0.04]')}>
                  <tab.Icon className={cn('h-5 w-5', active && 'text-gold-ink')} aria-hidden="true" />
                </span>
                {tab.short ?? tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
