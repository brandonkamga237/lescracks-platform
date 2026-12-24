import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ArrowLeft } from '@/components/icons';
import Collection from '@/components/surprise/Collection';
import DoorScene from '@/components/surprise/DoorScene';
import type { SurpriseMoment } from '@/hooks/useSurprise';
import { cn } from '@/lib/utils';
import type { SurprisePhase } from '@/services/types';
import { PREVIEW_SOURCE } from '@/lib/surprisePreview';

const DAY = 24 * 3600 * 1000;

/** Moments that never move: the preview shows a phase, it does not wait for it. */
const STILL: Record<SurprisePhase, SurpriseMoment> = {
  BEFORE: { phase: 'BEFORE', left: () => DAY / 2 },
  OPEN: { phase: 'OPEN', left: () => DAY },
  AFTER: { phase: 'AFTER', left: () => 0 },
};

const VIEWS: Array<[SurprisePhase | 'INSIDE', string]> = [['BEFORE', 'Avant'], ['OPEN', 'Ouverture'], ['INSIDE', 'Collection'], ['AFTER', 'Après']];

/** What visitors will see at each moment, for the team only: it reads the admin endpoints and opens nothing to anyone. */
export default function AdminSurprisePreview() {
  const [view, setView] = useState<SurprisePhase | 'INSIDE'>('OPEN');
  return (
    <main id="main-content" className={cn('h-[100dvh] overflow-hidden bg-yule-night', view === 'INSIDE' && 'pb-20')}>
      {view === 'INSIDE'
        ? <Collection source={PREVIEW_SOURCE} onReplay={() => setView('OPEN')} />
        : <DoorScene key={view} moment={STILL[view]} onEnter={() => setView('INSIDE')} />}
      <nav aria-label="Aperçu" className="fixed inset-x-0 bottom-4 z-[60] mx-auto flex w-max max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full bg-noir-700 p-1.5 font-geist text-sm shadow-float">
        <Link to="/admin/surprise" aria-label="Quitter l’aperçu" title="Quitter l’aperçu" className="grid h-10 w-10 place-items-center rounded-full text-t2 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden /></Link>
        {VIEWS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}
            className={cn('h-10 rounded-full px-3 transition-colors sm:px-4', view === key ? 'bg-gold-400 font-semibold text-black' : 'text-t2 hover:text-t1')}>{label}</button>
        ))}
      </nav>
    </main>
  );
}
