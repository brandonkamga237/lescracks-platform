import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

import AvatarPicker from '@/components/account/AvatarPicker';
import { Container } from '@/components/ui/container';
import { useSession } from '@/hooks/useSession';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/profil', label: 'Profil' },
  { to: '/profil/securite', label: 'Sécurité' },
];

/** The top of the account pages: whose account it is, and the two pages it is made of. */
export default function AccountHeader({ children }: { children?: ReactNode }) {
  const { name, user, refresh } = useSession();
  const { pathname } = useLocation();
  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : name || 'Ton compte';

  return (
    <Container className="pt-5 lg:pt-10">
      <header className="flex min-w-0 items-center gap-4 sm:gap-5">
        <AvatarPicker name={name} avatarUrl={user?.avatarUrl} onChanged={refresh} />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{fullName}</h1>
          {children}
        </div>
      </header>
      <nav aria-label="Mon compte" className="mt-5 flex gap-6 border-b border-line-soft">
        {TABS.map(({ to, label }) => (
          <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined}
            className={cn('-mb-px inline-flex min-h-11 items-center border-b-2 text-sm transition-colors', pathname === to ? 'border-gold-400 font-medium text-t1' : 'border-transparent text-t3 hover:text-t1')}>
            {label}
          </Link>
        ))}
      </nav>
    </Container>
  );
}
