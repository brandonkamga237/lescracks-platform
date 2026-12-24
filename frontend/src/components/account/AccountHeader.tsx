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
    <Container className="pt-6 lg:pt-12">
      <header className="flex min-w-0 items-center gap-4 sm:gap-5">
        <AvatarPicker name={name} avatarUrl={user?.avatarUrl} onChanged={refresh} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{fullName}</h1>
          {children}
        </div>
      </header>
      <nav aria-label="Mon compte" className="mt-7 inline-flex rounded-control bg-tint/[0.05] p-1">
        {TABS.map(({ to, label }) => (
          <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined}
            className={cn('inline-flex min-h-10 items-center rounded-[4px] px-4 text-sm transition-colors', pathname === to ? 'bg-tint/10 font-medium text-t1' : 'text-t3 hover:text-t1')}>
            {label}
          </Link>
        ))}
      </nav>
    </Container>
  );
}
