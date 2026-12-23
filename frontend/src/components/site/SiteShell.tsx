import { Suspense, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

import SignupNudge from '@/components/account/SignupNudge';
import VerifyEmailBanner from '@/components/account/VerifyEmailBanner';
import InstallAppBanner from '@/components/install/InstallAppBanner';
import SpaceSidebar from '@/components/space/SpaceSidebar';
import SpaceTabBar, { SpaceTopBar } from '@/components/space/SpaceTabBar';
import { upcomingTabs } from '@/components/space/spaceTabs';
import ThemeChoice from '@/components/common/ThemeChoice';
import { LEGAL_LINKS } from '@/config/site';
import { useSession } from '@/hooks/useSession';

// 44px under a finger, and no less than 32px under a mouse.
const FOOTER_LINK = 'inline-flex min-h-11 items-center transition-colors hover:text-t1 [@media(pointer:fine)]:min-h-8';

const SKIP = 'sr-only z-[60] rounded-full bg-gold-400 px-5 py-3 font-medium text-black focus:not-sr-only focus:fixed focus:left-5 focus:top-3';

function ContentLoading() {
  return (
    <div role="status" aria-label="Chargement" className="flex min-h-[60vh] items-center justify-center">
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-gold-400 border-t-transparent motion-reduce:animate-none" />
    </div>
  );
}

/**
 * The platform itself: one frame that stays put while only its content changes, with the dashboard
 * and the account for a member and the way to join for a visitor. A visitor's "/" is the landing,
 * which lives outside it.
 */
// The code of every page of the platform, fetched while the browser is idle: a tap on a tab
// then shows the page at once instead of downloading it first.
const PLATFORM_PAGES = [
  () => import('@/pages/MemberHome'), () => import('@/pages/Blog'), () => import('@/pages/BlogPost'),
  () => import('@/pages/Evenements'), () => import('@/pages/EvenementDetail'),
  () => import('@/pages/Formations'), () => import('@/pages/Profile'), () => import('@/pages/Security'),
];

export default function SiteShell() {
  const { pathname } = useLocation();
  const { isLoading, isSignedIn, isAdmin, user } = useSession();

  useEffect(() => {
    const whenIdle = window.requestIdleCallback ?? ((task: () => void) => window.setTimeout(task, 1500));
    const handle = whenIdle(() => PLATFORM_PAGES.forEach((load) => void load().catch(() => undefined)));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(handle);
  }, []);

  // Black until the session is known: a member never sees the visitor menu, or the landing, flash first.
  if (isLoading) return <div role="status" aria-label="Chargement" className="min-h-screen bg-page" />;

  const member = Boolean(isSignedIn && !isAdmin && user);
  if (pathname === '/' && !member) return <Outlet />;

  return (
    <div className="min-h-screen bg-page font-geist text-t1 antialiased lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#main-content" className={SKIP}>Aller au contenu</a>
      <SpaceSidebar member={member} />
      <div className="flex min-h-screen min-w-0 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SpaceTopBar member={member} />
        {member && <VerifyEmailBanner />}
        {/* Opacity only: moving between tabs happens all day, movement would tire. */}
        <main id="main-content" tabIndex={-1} key={pathname} className="flex-1 animate-page-in focus:outline-none">
          <Suspense fallback={<ContentLoading />}><Outlet /></Suspense>
        </main>
        {!member && <SignupNudge />}
        <footer className="border-t border-line-soft px-4 py-2 text-t4 sm:px-8 lg:py-3">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="flex flex-wrap items-center gap-x-3 text-xs sm:gap-x-6 sm:text-[13px]">
            <span>© {new Date().getFullYear()} LesCracks</span>
            {upcomingTabs.map((tab) => <Link key={tab.to} to={tab.to} className={`${FOOTER_LINK} lg:hidden`}>{tab.label}</Link>)}
            <Link to="/a-propos" className={FOOTER_LINK}>À propos</Link>
            {LEGAL_LINKS.map((link) => <Link key={link.to} to={link.to} className={FOOTER_LINK}>{link.short}</Link>)}
          </p>
          {/* A member's profile has its own row for it; on a phone, that one is enough. */}
          {pathname !== '/profil' && <div className={member ? 'hidden lg:block' : undefined}><ThemeChoice /></div>}
          </div>
        </footer>
      </div>
      <SpaceTabBar member={member} />
      {!isAdmin && <InstallAppBanner aboveTabBar />}
    </div>
  );
}
