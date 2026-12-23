import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import MemberAvatar from '@/components/space/MemberAvatar';
import { isTabActive, sidebarTabs } from '@/components/space/spaceTabs';
import { Button } from '@/components/ui/button';
import { COMMUNITY_LINK } from '@/config/site';
import { useSession } from '@/hooks/useSession';
import { cn } from '@/lib/utils';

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
      <div className="rounded-card border border-line-soft bg-card p-4">
        <p className="text-sm font-medium text-t1">Connecté en administrateur</p>
        <p className="mt-1 truncate text-xs text-t3">{name}</p>
        <Button asChild size="sm" className="mt-4 w-full"><Link to="/admin">Administration</Link></Button>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="rounded-card border border-line-soft bg-card p-4">
        <p className="text-sm font-medium text-t1">Ton espace t’attend.</p>
        <p className="mt-1.5 text-xs leading-relaxed text-t3">Inscris-toi aux rendez-vous et garde tes attestations au même endroit.</p>
        <Button asChild size="sm" className="mt-4 w-full"><Link to={`/inscription${back}`}>Rejoindre</Link></Button>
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

  const here = pathname.startsWith('/profil');
  return (
    <div className="flex items-center gap-1">
      <Link to="/profil" aria-label="Mon compte" aria-current={here ? 'page' : undefined}
        className={cn('flex min-w-0 flex-1 items-center gap-3 rounded-control p-2 transition-colors hover:bg-tint/[0.05]', here && 'bg-tint/[0.05]')}>
        <MemberAvatar name={name} avatarUrl={user?.avatarUrl} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-t1">{firstName || 'Membre'}</span>
          <span className="block truncate text-xs text-t4">Mon compte</span>
        </span>
      </Link>
      <button type="button" disabled={leaving} onClick={() => void leave()} aria-label={leaving ? 'Déconnexion…' : 'Se déconnecter'} title="Se déconnecter"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-control text-t4 transition-colors hover:bg-tint/[0.05] hover:text-t1 disabled:opacity-50">
        <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
    </div>
  );
}

/** The space on a wide screen: the platform's tabs down the side, the reader at the foot. */
export default function SpaceSidebar({ member }: { member: boolean }) {
  const { pathname } = useLocation();

  return (
    <aside className="hidden border-r border-line-soft lg:block">
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 pb-4 pt-7">
        <Link to="/" aria-label={member ? 'LesCracks, mon espace' : 'LesCracks, accueil'} className="px-3"><LesCracksLogo height={34} className="w-auto" /></Link>

        <nav aria-label="Navigation principale" className="mt-8">
          <ul className="space-y-1">
            {sidebarTabs(member).map((tab) => {
              const active = isTabActive(tab, pathname);
              return (
                <li key={tab.to}>
                  <Link to={tab.to} aria-current={active ? 'page' : undefined}
                    className={cn(ITEM, active ? 'bg-gold-400/10 font-semibold text-t1' : 'text-t2 hover:bg-tint/[0.05] hover:text-t1')}>
                    <tab.Icon className={cn('h-5 w-5 shrink-0', active ? 'text-gold-ink' : 'text-t4 group-hover:text-t2')} aria-hidden="true" />
                    {tab.label}
                    {tab.soon && <span className="ml-auto rounded-full bg-gold-400/15 px-2 py-0.5 text-[11px] font-semibold text-gold-ink">Bientôt</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 pt-8">
          <a href={COMMUNITY_LINK.href} target="_blank" rel="noopener noreferrer" aria-label="Le groupe WhatsApp, nouvel onglet" className={cn(ITEM, 'text-t2 hover:bg-tint/[0.05] hover:text-t1')}>
            <COMMUNITY_LINK.Icon className="h-5 w-5 shrink-0 text-mint" />
            Groupe WhatsApp
            <ArrowUpRight className="ml-auto h-4 w-4 text-t4" aria-hidden="true" />
          </a>
          <div className="border-t border-line-soft pt-3"><SidebarFoot member={member} /></div>
        </div>
      </div>
    </aside>
  );
}
