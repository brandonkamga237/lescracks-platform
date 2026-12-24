import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

import { ArrowRight } from '@/components/icons';
import Countdown from '@/components/surprise/Countdown';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useTimeLeft, type SurpriseMoment } from '@/hooks/useSurprise';
import { spokenTimeLeft, waitingLine } from '@/lib/surprise';

/** How long one line stays before the next. */
const TURN = 14_000;

function WaitingLine({ moment }: { moment: SurpriseMoment }) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTurn((count) => count + 1), TURN);
    return () => window.clearInterval(timer);
  }, []);
  const line = waitingLine(moment.left(), turn);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={line} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="truncate text-yule-frost">{line}</motion.span>
    </AnimatePresence>
  );
}

function OpenLine({ moment }: { moment: SurpriseMoment }) {
  const left = useTimeLeft(moment);
  return (
    <Link to="/surprise" className="group flex h-full min-w-0 items-center gap-2 text-yule-snow">
      <span className="truncate"><span className="font-semibold text-yule-lamp">La porte est ouverte.</span><span className="hidden sm:inline"> Elle se referme dans {spokenTimeLeft(left)}.</span></span>
      <span className="flex shrink-0 items-center gap-1 font-medium text-yule-lamp">Entrer<ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden="true" /></span>
    </Link>
  );
}

interface CountdownBarProps {
  moment: SurpriseMoment;
  onClose: () => void;
}

/** One line at the very top of the site. It scrolls away with the page, so it never costs reading room. */
export default function CountdownBar({ moment, onClose }: CountdownBarProps) {
  // What is pinned to the top of the window starts under it.
  useEffect(() => {
    document.documentElement.style.setProperty('--top-bar', '2.5rem');
    return () => { document.documentElement.style.removeProperty('--top-bar'); };
  }, []);

  return (
    <div role="region" aria-label="Compte à rebours" className="relative z-40 flex h-10 animate-page-in items-center justify-center gap-3 bg-gradient-to-r from-yule-night via-yule-dusk to-yule-night pl-4 pr-11 font-geist text-[13px] text-yule-snow sm:px-12">
      {moment.phase === 'OPEN' ? <OpenLine moment={moment} /> : (
        <Link to="/surprise" className="flex h-full min-w-0 items-center gap-3 sm:gap-4">
          <WaitingLine moment={moment} />
          <Countdown moment={moment} className="shrink-0 text-yule-lamp" />
        </Link>
      )}
      <DismissButton onClick={onClose} what="le compte à rebours" className="absolute right-1 top-0 text-yule-frost hover:text-yule-snow" />
    </div>
  );
}
