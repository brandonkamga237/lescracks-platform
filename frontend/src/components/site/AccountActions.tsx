import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { useSession } from '@/hooks/useSession';

const ARROW = <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />;

/** The way in from the bar: sign in and join for a visitor, their account for a member, whose home is the logo. */
export default function AccountActions({ isSignedIn }: { isSignedIn: boolean }) {
  const { isAdmin } = useSession();
  if (isSignedIn) {
    return (
      <Button asChild className="hidden font-semibold sm:inline-flex">{isAdmin ? <Link to="/admin">Administration {ARROW}</Link> : <Link to="/profil">Mon compte {ARROW}</Link>}</Button>
    );
  }
  return (
    <>
      <Button asChild variant="quiet" className="hidden px-4 sm:inline-flex"><Link to="/connexion">Se connecter</Link></Button>
      <Button asChild className="hidden font-semibold sm:inline-flex"><Link to="/inscription">Rejoindre {ARROW}</Link></Button>
    </>
  );
}
