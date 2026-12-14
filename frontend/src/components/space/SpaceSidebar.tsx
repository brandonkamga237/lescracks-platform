import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import MemberAvatar from '@/components/space/MemberAvatar';
import { isTabActive, sidebarGroups } from '@/components/space/spaceTabs';
import { Button } from '@/components/ui/button';
import { COMMUNITY_LINK } from '@/config/site';
import { useSession } from '@/hooks/useSession';
import { cn } from '@/lib/utils';

const GROUP_TITLE = 'mb-1 px-3 text-xs text-t4';
const ITEM = 'group relative flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] transition-colors';

/** Who is reading, at the foot of the sidebar: their account, the way to open one, or the back office for an admin. */
function SidebarFoot({ member }: { member: boolean }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { name, user, isAdmin, signOut } = useSession();
  const [leaving, setLeaving] = useState(false);
  const back = `?retour=${encodeURIComponent(`${pathname}${search}`)}`;

  // An admin reading the site keeps a way back to the back office.
  if (isAdmin) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <p className="text-sm font-medium text-white">Connecté en administrateur</p>
        <p className="mt-1 truncate text-xs text-t3">{name}</p>
        <Button asChild size="sm" className="mt-4 w-full font-semibold"><Link to="/admin">Administration</Link></Button>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <p className="text-sm font-medium text-white">Ton espace t’attend.</p>
        <p className="mt-1.5 text-xs leading-relaxed text-t3">Inscris-toi aux rendez-vous et garde tes attestations au même endroit.</p>
        <Button asChild size="sm" className="mt-4 w-full font-semibold"><Link to={`/inscription${back}`}>Rejoindre</Link></Button>
        <Button asChild size="sm" variant="quiet" className="mt-1 w-full"><Link to={`/connexion${back}`}>Se connecter</Link></Button>
      </div>
    );
  }

  const firstName = user?.firstName || name?.trim().split(/\s+/)[0];

  // Leave a members-only page first: signed out on it, its guard would send the reader to sign in again.
  async function leave() {
    setLeaving(true);
    navigate('/', { replace: true });
    try {
      await signOut();
    } finally {
      setLeaving(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 p-2">
        <MemberAvatar name={name} avatarUrl={user?.avatarUrl} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">{firstName || 'Membre'}</span>
          <span className="block truncate text-xs text-t4">{user?.email}</span>
        </span>
      </div>
      <button type="button" disabled={leaving} onClick={() => void leave()} className="mt-2 flex min-h-10 w-full items-center gap-3 rounded-full px-4 text-sm text-t4 transition-colors hover:text-white disabled:opacity-50">
        <LogOut className="h-4 w-4" aria-hidden="true" />{leaving ? 'Déconnexion…' : 'Se déconnecter'}
      </button>
    </>
  );
}

/** The space on a wide screen: the platform's tabs down the side, the reader at the foot. */
export default function SpaceSidebar({ member }: { member: boolean }) {
  const { pathname } = useLocation();

  return (
    <aside className="hidden border-r border-line-soft lg:block">
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 py-7">
        <Link to="/" aria-label={member ? 'LesCracks, mon espace' : 'LesCracks, accueil'} className="px-3"><LesCracksLogo height={34} className="w-auto" /></Link>

        <nav aria-label="Navigation principale" className="mt-10 space-y-6">
          {sidebarGroups(member).map((group) => (
            <div key={group.title ?? 'home'}>
              {group.title && <p className={GROUP_TITLE}>{group.title}</p>}
              <ul className="space-y-1">
                {group.tabs.map((tab) => {
                  const active = isTabActive(tab, pathname);
                  return (
                    <li key={tab.to}>
                      <Link
                        to={tab.to}
                        aria-current={active ? 'page' : undefined}
                        className={cn(ITEM, active ? 'font-semibold text-t1 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-gold-400' : 'text-t2 hover:text-t1')}
                      >
                        <tab.Icon className={cn('h-5 w-5 shrink-0', active ? 'text-gold-400' : 'text-t4 group-hover:text-t2')} aria-hidden="true" />
                        {tab.label}
                        {tab.soon && <span className="ml-auto rounded-full bg-gold-400/15 px-2 py-0.5 text-[11px] font-semibold text-gold-400">Bientôt</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div>
            <p className={GROUP_TITLE}>Communauté</p>
            <a href={COMMUNITY_LINK.href} target="_blank" rel="noopener noreferrer" aria-label="Le groupe WhatsApp, nouvel onglet" className={cn(ITEM, 'text-t2 hover:text-t1')}>
              <COMMUNITY_LINK.Icon className="h-5 w-5 shrink-0 text-mint" />
              WhatsApp
              <ArrowUpRight className="ml-auto h-4 w-4 text-t4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </nav>

        <div className="mt-auto pt-8"><div className="border-t border-white/10 pt-5"><SidebarFoot member={member} /></div></div>
      </div>
    </aside>
  );
}
