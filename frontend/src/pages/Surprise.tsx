import { lazy, Suspense, useState } from 'react';

import SEO from '@/components/common/SEO';
import DoorScene from '@/components/surprise/DoorScene';
import { Button } from '@/components/ui/button';
import { useSurprise } from '@/hooks/useSurprise';
import { track } from '@/lib/analytics';
import { EVENT_SOURCE } from '@/lib/surpriseSource';

// Fetched once the door is open: nothing of what is behind it reaches the browser before.
const Collection = lazy(() => import('@/components/surprise/Collection'));

const SEEN = 'lc:surprise:inside';

function wasInside(): boolean {
  try { return window.sessionStorage.getItem(SEEN) === '1'; } catch { return false; }
}

function remember(inside: boolean) {
  try { window.sessionStorage.setItem(SEEN, inside ? '1' : '0'); } catch { /* the opening plays again next time */ }
}

/** The event itself: the door before, during and after, and what is behind it while it is open. */
export default function Surprise() {
  const { moment, failed, refresh } = useSurprise();
  const [inside, setInside] = useState(wasInside);

  function go(next: boolean) {
    if (next) track('Surprise, entrée');
    remember(next);
    setInside(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <>
      <SEO title="Une surprise" description="Une porte, un veilleur, et une heure à attendre." url="/surprise" noindex />
      <main id="main-content" className="min-h-[100dvh] bg-yule-night">
        {!moment && failed && (
          <div role="alert" className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center font-geist text-yule-snow">
            <p className="text-lg font-semibold">La porte ne répond pas pour le moment.</p>
            <Button type="button" className="mt-6" onClick={refresh}>Réessayer</Button>
          </div>
        )}
        {moment && (moment.phase === 'OPEN' && inside
          ? <Suspense fallback={<div role="status" aria-label="Chargement" className="min-h-[100dvh] bg-yule-night" />}><Collection source={EVENT_SOURCE} moment={moment} onReplay={() => go(false)} /></Suspense>
          : <DoorScene moment={moment} onEnter={() => go(true)} />)}
      </main>
    </>
  );
}
