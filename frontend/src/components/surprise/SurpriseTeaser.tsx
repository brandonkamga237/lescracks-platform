import { useLocation } from 'react-router-dom';

import CountdownBar from '@/components/surprise/CountdownBar';
import WanderingKeeper from '@/components/surprise/WanderingKeeper';
import { useSession } from '@/hooks/useSession';
import { useSnooze } from '@/hooks/useSnooze';
import { useSurprise } from '@/hooks/useSurprise';

/** Where something else is going on: the back office, signing in, an exam, and the event itself. */
const ELSEWHERE = /^\/(admin|auth|connexion|inscription|reinitialiser|verifier-email|desabonnement|newsletter|bienvenue|surprise)(\/|$)|^\/examens\/[^/]+\/epreuve/;

/**
 * What the site shows of the event from any page: the time left and its keeper. Mounted once,
 * outside the routes, so that going from page to page never starts him over.
 */
export default function SurpriseTeaser() {
  const { moment } = useSurprise();
  const { pathname } = useLocation();
  const { isSignedIn, isAdmin, user } = useSession();
  // Named after the phase: closed while waiting, it still says when the door opens.
  const phase = moment?.phase ?? 'BEFORE';
  const [barClosed, closeBar] = useSnooze(`surprise-bar-${phase}`, 1);
  const [keeperGone, letGo] = useSnooze(`surprise-keeper-${phase}`, 1);

  if (!moment || moment.phase === 'AFTER') return null;
  const away = ELSEWHERE.test(pathname);
  const onLanding = pathname === '/' && !(isSignedIn && !isAdmin && user);
  return (
    <>
      {!away && !barClosed && <CountdownBar moment={moment} onClose={closeBar} />}
      {!keeperGone && <WanderingKeeper open={moment.phase === 'OPEN'} page={pathname} away={away} aboveTabs={!onLanding} onLeave={letGo} />}
    </>
  );
}
