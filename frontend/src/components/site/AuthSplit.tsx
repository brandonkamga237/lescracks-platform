import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import { LEGAL_LINKS } from '@/config/site';

interface AuthSplitProps {
  title: string;
  lead: string;
  /** At the foot of the gold block, on a wide screen: what is going on inside. */
  aside?: ReactNode;
  children: ReactNode;
}

/**
 * The door of the platform, built like the logo: a gold block that speaks, joined to the page where
 * one answers. On a phone the block is a band above the form.
 */
export default function AuthSplit({ title, lead, aside, children }: AuthSplitProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-page font-geist text-t1 antialiased lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col bg-gold-400 px-5 pb-7 pt-4 text-black sm:px-10 sm:pb-10 lg:px-12 lg:py-10 xl:px-16">
        <Link to="/" className="group -ml-1 inline-flex min-h-11 items-center gap-2 self-start pr-3 text-sm font-medium">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />Retour à l’accueil
        </Link>
        <div className="mt-5 lg:my-auto lg:py-12">
          <h1 id="auth-title" className="max-w-[11ch] text-balance font-display text-[2.5rem] font-bold leading-[0.98] tracking-tight sm:max-w-none sm:text-5xl lg:max-w-[9ch] lg:text-6xl xl:text-7xl">{title}</h1>
          <p className="mt-3 max-w-sm text-pretty text-[15px] leading-relaxed lg:mt-6 lg:text-lg">{lead}</p>
        </div>
        {aside && <div className="hidden lg:block">{aside}</div>}
      </div>
      <div className="flex flex-1 flex-col px-5 sm:px-10">
        <Link to="/" aria-label="LesCracks, accueil" className="mt-9 hidden self-end lg:block"><LesCracksLogo height={36} className="w-auto" /></Link>
        <main id="main-content" tabIndex={-1} aria-labelledby="auth-title" className="mx-auto flex w-full max-w-[27rem] flex-1 flex-col py-8 focus:outline-none lg:justify-center">{children}</main>
        <footer className="flex flex-wrap items-center justify-center gap-x-6 pb-4 text-xs text-t4">
          <span>© {new Date().getFullYear()} LesCracks</span>
          {LEGAL_LINKS.map((link) => <Link key={link.to} to={link.to} className="inline-flex min-h-11 items-center transition-colors hover:text-t1 [@media(pointer:fine)]:min-h-8">{link.label}</Link>)}
        </footer>
      </div>
    </div>
  );
}
