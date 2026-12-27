import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import Countdown from '@/components/surprise/Countdown';
import GreatDoor from '@/components/surprise/GreatDoor';
import Keeper from '@/components/surprise/Keeper';
import NightBackdrop from '@/components/surprise/NightBackdrop';
import Snowfall from '@/components/surprise/Snowfall';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import type { SurpriseMoment } from '@/hooks/useSurprise';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** How long the keeper takes to reach the door, and the door to open enough to walk in. */
const ARRIVAL = 3.4;
const OPENING = 2200;
const CROSSING = 1.3;

type Act = 'waiting' | 'ready' | 'opened' | 'closed';

interface WordsProps {
  title: string;
  text: string;
  children?: React.ReactNode;
  delay?: number;
}

function Words({ title, text, children, delay = 0 }: WordsProps) {
  const rise = (order: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: delay + order * 0.22, ease: EASE } });
  return (
    <motion.div exit={{ opacity: 0, transition: { duration: 0.35 } }} className="mx-auto max-w-2xl text-center">
      <motion.h1 {...rise(0)} className="text-balance font-display text-[min(2.5rem,6dvh)] font-bold leading-[1.02] tracking-tight text-yule-snow sm:text-[min(3.75rem,7.5dvh)] lg:text-[min(4.5rem,8.5dvh)] short:text-[min(2.5rem,10dvh)]">{title}</motion.h1>
      <motion.p {...rise(1)} className="mx-auto mt-[min(1.25rem,2dvh)] max-w-md text-pretty text-[min(1rem,2.6dvh)] leading-relaxed text-yule-frost sm:text-[min(1.125rem,2.6dvh)] short:!text-sm">{text}</motion.p>
      {children && <motion.div {...rise(2)} className="mt-[min(2rem,3dvh)] flex justify-center">{children}</motion.div>}
    </motion.div>
  );
}

interface DoorSceneProps {
  moment: SurpriseMoment;
  /** Someone without a session sees the door but cannot open it: the ways to sign in. */
  guest?: { signIn: () => void; register: () => void };
  /** The visitor walked through the door. */
  onEnter: () => void;
}

/**
 * One scene for the whole event: the door is shut and guarded while waiting, opens under the
 * visitor's hand on the day, and is shut again afterwards. Someone who waits in front of it sees the
 * hour strike without reloading anything.
 */
export default function DoorScene({ moment, guest, onEnter }: DoorSceneProps) {
  const [opened, setOpened] = useState(false);
  const [welcoming, setWelcoming] = useState(false);
  const [crossing, setCrossing] = useState(false);
  // Someone already in front of the door when it is time has seen the keeper arrive.
  const [arrives] = useState(moment.phase === 'OPEN');
  const [there, setThere] = useState(!arrives);
  const { phase } = moment;
  const act: Act = phase === 'BEFORE' ? 'waiting' : phase === 'AFTER' ? 'closed' : welcoming ? 'opened' : 'ready';

  useEffect(() => {
    if (!opened) return;
    const timer = window.setTimeout(() => setWelcoming(true), OPENING);
    return () => window.clearTimeout(timer);
  }, [opened]);

  return (
    <div className="relative isolate flex h-full flex-col overflow-hidden bg-yule-night font-geist text-yule-snow">
      <motion.div className="absolute inset-0 -z-10 origin-[50%_62%]" animate={crossing ? { scale: 1.9 } : undefined} transition={{ duration: CROSSING, ease: [0.5, 0, 0.8, 0.4] }}>
        <NightBackdrop />
      </motion.div>
      <Snowfall className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-yule-snow" />

      <header className="flex shrink-0 items-center justify-between px-5 pt-3 sm:px-8 sm:pt-5">
        <Link to="/" aria-label="LesCracks, accueil"><LesCracksLogo height={32} className="w-auto" /></Link>
        {phase === 'BEFORE' && guest && <Button type="button" variant="quiet" size="sm" onClick={guest.signIn} className="text-yule-frost hover:text-yule-snow">Me connecter</Button>}
        {phase === 'OPEN' && !guest && <Button type="button" variant="quiet" size="sm" onClick={onEnter} className="text-yule-frost hover:text-yule-snow">Passer</Button>}
      </header>

      <div className="flex min-h-0 flex-1 flex-col short:flex-row">
        <div className="flex h-[clamp(12.5rem,40dvh,17rem)] shrink-0 items-center justify-center px-5 pt-2 sm:h-[clamp(12.5rem,40dvh,20rem)] short:h-full short:flex-1" aria-live="polite">
          <AnimatePresence mode="wait">
            {act === 'waiting' && (
              <Words key="waiting" title="Quelque chose se prépare." text={guest ? 'La porte s’ouvrira à minuit, pour les membres.' : 'Le veilleur est arrivé en avance. La porte, elle, attendra son heure.'}>
                <Countdown moment={moment} size="large" className="text-yule-lamp" />
              </Words>
            )}
            {act === 'ready' && guest && (
              <Words key="guest" title="C’est l’heure." text="Il te faut juste un compte pour ouvrir la porte." delay={arrives ? 1.6 : 0}>
                <div className="flex items-center justify-center gap-1 sm:gap-3">
                  <Button type="button" size="lg" onClick={guest.signIn} className="whitespace-nowrap px-4 sm:px-7">Me connecter</Button>
                  <Button type="button" size="lg" variant="quiet" onClick={guest.register} className="whitespace-nowrap px-4 text-yule-snow sm:px-7">Créer un compte</Button>
                </div>
              </Words>
            )}
            {act === 'ready' && !guest && !opened && (
              <Words key="ready" title="C’est l’heure." text="La porte n’attend plus que toi." delay={arrives ? 1.6 : 0}>
                <Button type="button" size="lg" onClick={() => setOpened(true)}>Ouvrir la porte</Button>
              </Words>
            )}
            {act === 'opened' && (
              <Words key="opened" title="Joyeux Noël." text="Merci d’avoir passé un bout de l’année avec nous. On t’a préparé quelque chose, et c’est juste là, derrière la porte.">
                <Button type="button" size="lg" onClick={() => setCrossing(true)}>Entrer</Button>
              </Words>
            )}
            {act === 'closed' && (
              <Words key="closed" title="La porte s’est refermée." text="C’était pour Noël, le temps d’une journée. Merci à toutes les personnes qui sont passées.">
                <Link to="/blog" className={cn(buttonVariants({ size: 'lg' }))}>Retrouver le blog</Link>
              </Words>
            )}
          </AnimatePresence>
        </div>

        <motion.div className="relative mx-auto mb-[13dvh] flex min-h-0 w-full flex-1 origin-[50%_70%] justify-center" animate={crossing ? { scale: 7 } : undefined} transition={{ duration: CROSSING, ease: [0.5, 0, 0.8, 0.4] }}>
          <div className="absolute bottom-0 h-full max-h-[21rem] pt-[min(2.5rem,5dvh)] sm:max-h-[25rem]">
            <GreatDoor open={opened} lit={phase !== 'AFTER'} />
            {phase !== 'AFTER' && (
              <motion.div className="absolute -bottom-8 right-full -mr-10 w-28 sm:-bottom-9 sm:mr-6 sm:w-36" initial={arrives ? { x: '-60vw' } : false} animate={{ x: 0 }} transition={{ duration: ARRIVAL, ease: 'linear' }} onAnimationComplete={() => setThere(true)}>
                <Keeper walking={!there} mood={act === 'waiting' ? 'calm' : 'glad'} className="w-full" />
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Through the door, there is only light; the collection appears out of it. */}
      <AnimatePresence>
        {crossing && (
          <motion.div className="fixed inset-0 z-50 bg-yule-lamp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: CROSSING * 0.6, delay: CROSSING * 0.4, ease: 'easeIn' }} onAnimationComplete={onEnter} />
        )}
      </AnimatePresence>
    </div>
  );
}
