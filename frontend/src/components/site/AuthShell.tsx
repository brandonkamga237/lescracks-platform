import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import { LEGAL_LINKS } from '@/config/site';

/**
 * The airlock between the landing and the platform: no menu to wander off through,
 * only the way back and the form.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-black font-geist text-white antialiased">
      <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between px-4 pt-5 sm:px-8 sm:pt-7">
        <Link to="/" aria-label="LesCracks, accueil"><LesCracksLogo height={36} className="w-auto" /></Link>
        <Link to="/" className="group inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />Retour à l’accueil
        </Link>
      </header>
      <main id="main-content" tabIndex={-1} className="flex flex-1 items-start justify-center px-4 py-6 focus:outline-none sm:items-center sm:px-8 sm:py-4">{children}</main>
      <footer className="flex flex-wrap items-center justify-center gap-x-6 px-4 pb-4 text-xs text-t4">
        <span>© {new Date().getFullYear()} LesCracks</span>
        {LEGAL_LINKS.map((link) => <Link key={link.to} to={link.to} className="inline-flex min-h-11 items-center transition-colors hover:text-t1 [@media(pointer:fine)]:min-h-8">{link.label}</Link>)}
      </footer>
    </div>
  );
}
