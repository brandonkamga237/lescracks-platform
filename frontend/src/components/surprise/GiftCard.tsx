import { useState } from 'react';
import { motion } from 'framer-motion';

import { Check, Download } from '@/components/icons';
import GiftCover from '@/components/surprise/GiftCover';
import { EASE } from '@/lib/motion';
import { fileSize, KIND_LABELS } from '@/lib/surprise';
import { cn } from '@/lib/utils';
import type { SurpriseItem } from '@/services/types';

const PAPERS = [
  { paper: 'bg-yule-cloak', ribbon: 'bg-gold-300', bow: 'text-gold-300' },
  { paper: 'bg-yule-haze', ribbon: 'bg-yule-snow', bow: 'text-yule-snow' },
  { paper: 'bg-gold-500', ribbon: 'bg-yule-shade', bow: 'text-yule-shade' },
];

/** The paper around a gift, torn open down the middle the first time it is seen. */
function Wrapping({ turn }: { turn: number }) {
  const [gone, setGone] = useState(false);
  const { paper, ribbon, bow } = PAPERS[turn % PAPERS.length];
  if (gone) return null;
  const delay = 0.35 + (turn % 5) * 0.12;
  const half = (side: 'left' | 'right') => (
    <motion.span variants={{ wrapped: { x: 0, rotate: 0 }, open: { x: side === 'left' ? '-108%' : '108%', rotate: side === 'left' ? -9 : 9, transition: { duration: 0.85, delay, ease: [0.6, 0, 0.3, 1] } } }}
      className={cn('absolute -inset-y-3 w-1/2', side === 'left' ? 'left-0 origin-bottom-left' : 'right-0 origin-bottom-right', paper)}>
      <span className="absolute inset-0 opacity-20 [background-image:radial-gradient(theme(colors.yule.snow)_1.5px,transparent_2px)] [background-size:18px_18px]" />
      <span className={cn('absolute inset-y-0 w-[9%]', side === 'left' ? 'right-0' : 'left-0', ribbon)} />
      <span className={cn('absolute inset-x-0 top-[38%] h-[6%]', ribbon)} />
    </motion.span>
  );
  return (
    <motion.span aria-hidden="true" className="absolute inset-0 motion-reduce:hidden" initial="wrapped" whileInView="open" viewport={{ once: true, amount: 0.35 }} onAnimationComplete={(name) => { if (name === 'open') setGone(true); }}>
      {half('left')}
      {half('right')}
      {/* Centred by its parent: the motion writes its own transform. */}
      <span className="absolute left-[27%] top-[41%] w-[46%] -translate-y-1/2">
        <motion.svg viewBox="0 0 100 60" variants={{ wrapped: { opacity: 1, scale: 1, y: 0 }, open: { opacity: 0, scale: 1.3, y: -22, transition: { duration: 0.45, delay: delay - 0.2, ease: EASE } } }}
          className={cn('block w-full fill-current', bow)}>
          <path d="M50 30 C36 4 6 0 6 20 C6 42 36 42 50 30 Z M50 30 C64 4 94 0 94 20 C94 42 64 42 50 30 Z M48 30 L30 60 L42 56 L52 34 Z M52 30 L70 60 L58 56 L48 34 Z" />
          <circle cx="50" cy="29" r="8" className="fill-yule-night/25" />
        </motion.svg>
      </span>
    </motion.span>
  );
}

interface GiftCardProps {
  item: SurpriseItem;
  cover: string;
  /** Its place on the page: neighbours are wrapped differently, and open one after the other. */
  turn: number;
  taken: boolean;
  onOpen: () => void;
  onTake: () => void;
}

export default function GiftCard({ item, cover, turn, taken, onOpen, onTake }: GiftCardProps) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden rounded-card shadow-float transition-transform duration-300 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        <GiftCover item={item} src={cover} />
        <Wrapping turn={turn} />
      </div>
      <div className="mt-3.5 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-snug tracking-normal text-yule-snow sm:text-base">
            <button type="button" onClick={onOpen} className="line-clamp-3 text-left [overflow-wrap:anywhere] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-card focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-gold-400">{item.title}</button>
          </h3>
          <p className="mt-1 text-[13px] text-yule-frost">{taken ? 'Déjà pris' : `${KIND_LABELS[item.kind]} · ${fileSize(item.size)}`}</p>
        </div>
        <button type="button" onClick={onTake} aria-label={`Télécharger ${item.title}`} title="Télécharger"
          className={cn('relative z-10 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors [@media(pointer:fine)]:h-9 [@media(pointer:fine)]:w-9', taken ? 'text-yule-lamp hover:bg-yule-snow/10' : 'bg-yule-snow/10 text-yule-snow hover:bg-gold-400 hover:text-black')}>
          {taken ? <Check className="h-5 w-5" aria-hidden /> : <Download className="h-[18px] w-[18px]" aria-hidden />}
        </button>
      </div>
    </article>
  );
}
