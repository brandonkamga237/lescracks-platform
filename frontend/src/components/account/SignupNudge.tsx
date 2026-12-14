import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from '@/components/icons';

import { useSession } from '@/hooks/useSession';
import { Button } from '@/components/ui/button';

const SNOOZED = 'lescracks.nudge.snoozedUntil';
const WEEK = 7 * 24 * 3600 * 1000;

function read(storage: Storage, key: string) {
  try { return storage.getItem(key); } catch { return null; }
}
function write(storage: Storage, key: string, value: string) {
  try { storage.setItem(key, value); } catch { /* storage blocked: « Plus tard » lasts this visit */ }
}

/**
 * One invitation to create an account, for visitors who are clearly interested: from their third
 * page, in the flow after the content so it never covers or interrupts it, and silent for a week
 * after « Plus tard ». The platform frame stays mounted between pages, so it can count them.
 */
export default function SignupNudge() {
  const { pathname, search } = useLocation();
  const { isSignedIn, socialSignIn } = useSession();
  const [trail, setTrail] = useState({ path: pathname, pages: 1 });
  const [dismissed, setDismissed] = useState(() => Number(read(localStorage, SNOOZED) ?? '0') > Date.now());
  const reading = new URLSearchParams(search).has('lecture');

  if (trail.path !== pathname) setTrail({ path: pathname, pages: trail.pages + 1 });

  if (dismissed || trail.pages < 3 || isSignedIn || reading) return null;

  function later() {
    write(localStorage, SNOOZED, String(Date.now() + WEEK));
    setDismissed(true);
  }

  const from = `${pathname}${search}`;
  return (
    <aside aria-labelledby="nudge-title"
      className="relative mx-4 mb-8 rounded-lg border border-line-strong bg-card p-5 sm:mx-8 sm:max-w-md">
      <button type="button" onClick={later} aria-label="Fermer" className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded text-t4 transition-colors hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
      <p id="nudge-title" className="pr-8 font-medium text-t1">Crée ton compte LesCracks</p>
      <p className="mt-1.5 text-sm leading-relaxed text-t3">Les nouveaux articles par email et les ateliers. Dix secondes avec Google.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="button" onClick={() => void socialSignIn('google', from)} className="flex-1">Continuer avec Google</Button>
        <Button asChild variant="secondary" className="flex-1"><Link to="/inscription" state={{ from }}>Avec mon email</Link></Button>
      </div>
      <button type="button" onClick={later} className="mt-3 text-xs text-t4 underline-offset-4 hover:text-t2 hover:underline">Plus tard</button>
    </aside>
  );
}
