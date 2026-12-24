import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';

import Keeper from '@/components/surprise/Keeper';
import { useScrollingDown } from '@/hooks/useScrollingDown';
import { useTyping } from '@/hooks/useTyping';
import { useWander } from '@/hooks/useWander';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

const WAITING = ['Chut.', 'Je ne peux rien dire.', 'Encore un peu de patience.', 'Non, vraiment, je ne dirai rien.', 'Il fait froid, hein ?', 'On se retrouve à minuit.'];
const OPEN = ['C’est l’heure. Tu viens ?', 'La porte est ouverte.', 'Entre, il fait bon à l’intérieur.'];

/** How long he stays and talks before going on his way. */
const CHAT = 5200;

interface WanderingKeeperProps {
  open: boolean;
  /** The page on screen: he notices when it changes. */
  page: string;
  /** Another page needs the whole screen: he waits out of sight, and comes back where he was. */
  away: boolean;
  /** Above the phone's tab bar, or on the edge of the window. */
  aboveTabs: boolean;
  onLeave: () => void;
}

/** The keeper crossing the foot of the site. Only he takes clicks: the page under him stays free. */
export default function WanderingKeeper({ open, page, away, aboveTabs, onLeave }: WanderingKeeperProps) {
  const track = useRef<HTMLDivElement>(null);
  const typing = useTyping();
  const scrolling = useScrollingDown();
  const [said, setSaid] = useState<number | null>(null);
  const turn = useRef(0);
  const jump = useAnimationControls();
  const hidden = away || typing || (scrolling && said === null);
  const { x, facing, walking, duration, call, halt } = useWander(track, !away);
  const lines = open ? OPEN : WAITING;

  // A new page: he sets off again, as if he had followed.
  const seen = useRef(page);
  useEffect(() => {
    if (seen.current === page) return;
    seen.current = page;
    setSaid(null);
    if (!away) call();
  }, [page, away, call]);

  useEffect(() => {
    if (said === null) return;
    const timer = window.setTimeout(() => setSaid(null), CHAT);
    return () => window.clearTimeout(timer);
  }, [said]);

  function greet() {
    halt(CHAT + 600);
    setSaid(turn.current++ % lines.length);
    void jump.start({ y: [0, -16, 0, -5, 0], transition: { duration: 0.55, times: [0, 0.35, 0.65, 0.82, 1] } });
  }

  return (
    <div className={cn('pointer-events-none fixed inset-x-0 z-20 font-geist lg:bottom-0 lg:left-64', aboveTabs ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))]' : 'bottom-[env(safe-area-inset-bottom)]')}>
      <div ref={track} className="mr-20 sm:mr-28">
        {/* As wide as the track: moving it by a share of its own width moves him along by that share. */}
        <div className="transition-transform ease-linear" style={{ transform: `translateX(${x * 100}%)`, transitionDuration: `${duration}ms` }}>
          <div className={cn('relative w-16 transition-transform duration-500 ease-out motion-reduce:transition-none sm:w-20', hidden && 'invisible translate-y-[115%] [transition-property:transform,visibility]')}>
            <AnimatePresence>
              {said !== null && (
                <motion.div key="said" initial={{ opacity: 0, y: 8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.25, ease: EASE }}
                  className={cn('pointer-events-auto absolute bottom-full mb-2 w-max max-w-[15rem] rounded-card bg-yule-dusk px-4 py-3 text-sm text-yule-snow shadow-float', x > 0.5 ? 'right-0 origin-bottom-right' : 'left-0 origin-bottom-left')}>
                  <p role="status" className="text-sm">{lines[said % lines.length]}</p>
                  <p className="mt-1.5 flex gap-4 text-xs">
                    {open && <Link to="/surprise" className="font-semibold text-yule-lamp underline underline-offset-4">J’arrive</Link>}
                    <button type="button" onClick={onLeave} className="text-yule-frost underline decoration-yule-frost/40 underline-offset-4 hover:text-yule-snow">Le laisser partir</button>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            <motion.button type="button" onClick={greet} onPointerEnter={(event) => { if (event.pointerType === 'mouse') halt(2500); }} aria-label="Le veilleur à la lanterne"
              animate={jump}
              className="pointer-events-auto block w-full cursor-pointer rounded-full">
              <span className="block transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${facing})` }}>
                <Keeper walking={walking} mood={said !== null || open ? 'glad' : 'calm'} className="w-full" />
              </span>
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
