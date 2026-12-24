import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

import { ADMIN_NAV, currentEntry } from '@/components/admin/adminNav';
import type { AdminNavEntry } from '@/components/admin/adminNav';
import LesCracksLogo from '@/components/common/LesCracksLogo';
import { ArrowUpRight, GraduationCap, LayoutDashboard, LogOut, Menu, Users } from '@/components/icons';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { examsWaiting } from '@/lib/adminInbox';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';

/** On a phone one checks what waits, the exams and the members; the rest is behind « Menu ». */
const PHONE_TABS: AdminNavEntry[] = [
  { to: '/admin', label: 'Accueil', icon: LayoutDashboard },
  { to: '/admin/examens', label: 'Examens', icon: GraduationCap },
  { to: '/admin/membres', label: 'Membres', icon: Users },
];

const TAB_ITEM = 'flex min-h-14 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400';

interface AdminLayoutProps { children: React.ReactNode }

interface WorkspaceNavProps {
  /** What waits behind an entry, by address. */
  waiting: Record<string, number>;
  onNavigate?: () => void;
  /** The desktop sidebar is driven by a mouse: tighter rows. */
  compact?: boolean;
}

function WorkspaceNav({ waiting, onNavigate, compact = false }: WorkspaceNavProps) {
  return (
    <nav aria-label="Administration" className={compact ? 'space-y-3' : 'space-y-5'}>
      {ADMIN_NAV.map((group, index) => (
        <div key={group.label ?? index}>
          {group.label && <p className="mb-1 px-3 text-xs font-medium text-t4">{group.label}</p>}
          <ul>
            {group.entries.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink to={to} end={to === '/admin'} onClick={onNavigate}
                  className={({ isActive }) => cn('flex items-center gap-3 rounded px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400', compact ? 'min-h-9' : 'min-h-11',
                    isActive ? 'bg-noir-700 font-semibold text-t1' : 'text-t3 hover:bg-noir-800 hover:text-t1')}>
                  {({ isActive }) => (
                    <>
                      <Icon className={cn('h-[18px] w-[18px]', isActive && 'text-gold-ink')} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {Boolean(waiting[to]) && <span className="rounded-full bg-gold-400 px-1.5 text-xs font-bold tabular-nums leading-5 text-black">{waiting[to]}<span className="sr-only"> en attente</span></span>}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** The back office: every page in the menu on the left, what waits counted beside it, and the page itself. */
export default function AdminLayout({ children }: AdminLayoutProps) {
  const { name, signOut } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const current = currentEntry(location.pathname);
  // Asked again on every page of the menu, so that what was just handled leaves the count.
  const exams = useApi((signal) => adminApi.exams(signal), [current.to], 'admin:menu:exams');
  const reported = useApi((signal) => adminApi.comments(true, 0, signal), [current.to], 'admin:menu:comments');
  const waiting = { '/admin/examens': examsWaiting(exams.data ?? []), '/admin/commentaires': reported.data?.totalElements ?? 0 };
  const elsewhere = menuOpen || !PHONE_TABS.some((tab) => tab.to === current.to);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  async function logout() {
    setBusy(true);
    setFailure(null);
    try { await signOut(); navigate('/admin/connexion', { replace: true }); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'La déconnexion a échoué. Réessaie.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="min-h-[100dvh] bg-black pb-[calc(3.5rem+env(safe-area-inset-bottom))] text-t1 selection:bg-gold-400/30 lg:pb-0">
      <a href="#admin-content" className="sr-only z-[60] rounded bg-gold-400 px-5 py-3 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line-soft bg-noir-900 lg:flex">
        <Link to="/admin" aria-label="LesCracks, accueil de l’administration" className="shrink-0 px-6 pb-4 pt-5"><LesCracksLogo className="h-7 w-auto" /></Link>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin]"><WorkspaceNav waiting={waiting} compact /></div>
        <div className="shrink-0 border-t border-line-soft p-3">
          <Link to="/" className="flex min-h-9 items-center justify-between rounded px-3 text-sm text-t3 transition-colors hover:bg-noir-800 hover:text-t1">Voir le site<ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
          <div className="flex items-center gap-2 pl-3">
            <p className="min-w-0 flex-1 truncate text-sm text-t2">{name || 'Administrateur'}</p>
            <button type="button" disabled={busy} onClick={() => void logout()} aria-label={busy ? 'Déconnexion en cours' : 'Se déconnecter'} title="Se déconnecter" className="grid h-9 w-9 place-items-center rounded text-t3 transition-colors hover:bg-noir-800 hover:text-t1 disabled:opacity-50"><LogOut className="h-4 w-4" aria-hidden /></button>
          </div>
          {failure && <p role="alert" className="px-3 pt-1 text-xs text-error-ink">{failure}</p>}
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="mode-raised sticky top-0 z-30 border-b border-line-soft px-4 sm:px-8 lg:hidden">
          <div className="flex h-14 items-center gap-4">
            <Link to="/admin" aria-label="LesCracks, accueil de l’administration" className="shrink-0"><LesCracksLogo height={26} className="w-auto" /></Link>
            <p className="min-w-0 truncate text-sm font-medium text-t2">{current.label}</p>
          </div>
        </header>
        <main id="admin-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 outline-none sm:px-8 sm:py-8">{children}</main>
      </div>

      <nav aria-label="Raccourcis" className="mode-raised fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-4">
          {PHONE_TABS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} end={to === '/admin'} className={({ isActive }) => `${TAB_ITEM} ${isActive ? 'text-gold-ink' : 'text-t3'}`}>
                <span className="relative"><Icon className="h-5 w-5" aria-hidden />{to === '/admin/examens' && waiting[to] > 0 && <span className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-gold-400" />}</span>
                {label}
              </NavLink>
            </li>
          ))}
          <li>
            <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
              <DialogTrigger asChild>
                <button type="button" className={`${TAB_ITEM} ${elsewhere ? 'text-gold-ink' : 'text-t3'}`}><Menu className="h-5 w-5" aria-hidden />Menu</button>
              </DialogTrigger>
              <DialogContent position="bottom" className="mode-raised border-line bg-card">
                <DialogTitle className="pr-8 font-display text-lg font-bold text-t1">Administration</DialogTitle>
                <DialogDescription className="sr-only">Toutes les pages de l’administration</DialogDescription>
                <WorkspaceNav waiting={waiting} onNavigate={() => setMenuOpen(false)} />
                <div className="grid grid-cols-2 gap-2 border-t border-line-soft pt-4">
                  <Link to="/" className="btn-secondary">Voir le site<ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
                  <button type="button" disabled={busy} onClick={() => void logout()} className="btn-secondary text-t3"><LogOut className="h-4 w-4" aria-hidden />{busy ? 'Déconnexion…' : 'Déconnexion'}</button>
                </div>
                {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
              </DialogContent>
            </Dialog>
          </li>
        </ul>
      </nav>
    </div>
  );
}
