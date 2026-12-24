import { useId } from 'react';

import { cn } from '@/lib/utils';

export type KeeperMood = 'calm' | 'glad';

interface KeeperProps {
  walking?: boolean;
  mood?: KeeperMood;
  className?: string;
}

/**
 * The keeper of the event: a small hooded figure who walks through the night with a lantern.
 * Drawn facing right; whoever places him turns him around.
 */
export default function Keeper({ walking = false, mood = 'calm', className }: KeeperProps) {
  const id = useId();
  const cloak = `${id}cloak`;
  const glow = `${id}glow`;
  const eye = 'animate-blink fill-yule-lamp [transform-box:fill-box] [transform-origin:center] motion-reduce:animate-none';
  return (
    <svg viewBox="0 0 150 150" aria-hidden="true" className={cn('overflow-visible', className)}>
      <defs>
        <linearGradient id={cloak} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" className="[stop-color:theme(colors.yule.shade)]" />
          <stop offset="0.75" className="[stop-color:theme(colors.yule.cloak)]" />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" className="[stop-color:theme(colors.yule.lamp)]" stopOpacity="0.55" />
          <stop offset="0.45" className="[stop-color:theme(colors.gold.400)]" stopOpacity="0.16" />
          <stop offset="1" className="[stop-color:theme(colors.gold.400)]" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* His boots, out of step with each other. */}
      <g className="fill-yule-bark">
        <ellipse cx="50" cy="141" rx="10" ry="6" className={cn(walking && 'animate-step motion-reduce:animate-none')} />
        <ellipse cx="70" cy="141" rx="10" ry="6" className={cn(walking && 'animate-step [animation-delay:-260ms] motion-reduce:animate-none')} />
      </g>

      <g className={cn('[transform-box:fill-box] [transform-origin:50%_100%]', walking && 'animate-stride motion-reduce:animate-none')}>
        {/* The far side of the hood falls back into a point. */}
        <path d="M34 40 C22 34 14 40 7 52 C18 48 26 52 31 60 Z" className="fill-yule-shade" />
        <path d="M61 16 C39 15 27 34 28 58 C22 86 19 112 17 134 C34 143 86 143 102 134 C100 108 96 84 91 62 C94 36 82 17 61 16 Z" fill={`url(#${cloak})`} />
        {/* The two edges of the cloak, and its hem. */}
        <path d="M66 86 C64 106 65 124 67 140" fill="none" strokeWidth="2" className="stroke-yule-shade" />
        <path d="M17 134 C34 143 86 143 102 134 L102.6 128 C86 137 34 137 17.6 128 Z" className="fill-gold-400" />

        {/* The dark of the hood, where only the eyes show. */}
        <path d="M66 28 C49 28 42 41 43 56 C44 72 55 80 68 79 C82 78 89 67 88 53 C87 38 80 28 66 28 Z" className="fill-yule-night" />
        {mood === 'glad' ? (
          <g fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-yule-lamp">
            <path d="M57 57 Q62 49 67 57" />
            <path d="M75 56 Q79 49 84 56" />
          </g>
        ) : (
          <>
            <ellipse cx="62" cy="54" rx="4.2" ry="5.6" className={eye} />
            <ellipse cx="79" cy="53" rx="3.9" ry="5.4" className={eye} />
          </>
        )}
        <circle cx="67" cy="85" r="4" className="fill-gold-400" />

        {/* The staff he holds, and the lantern that swings from it. */}
        <path d="M84 100 C98 88 108 74 116 52 Q119 45 126 46" fill="none" strokeWidth="4.5" strokeLinecap="round" className="stroke-yule-wood" />
        <circle cx="90" cy="96" r="8" className="fill-yule-shade" />
        <g className="animate-lantern [transform-origin:126px_46px] motion-reduce:animate-none">
          <circle cx="126" cy="75" r="46" fill={`url(#${glow})`} className="animate-flame [transform-origin:126px_75px] motion-reduce:animate-none" />
          <path d="M126 46 V56" strokeWidth="2.5" className="stroke-gold-600" />
          <path d="M115 63 Q126 50 137 63 Z" className="fill-gold-600" />
          <rect x="117" y="63" width="18" height="24" rx="3" className="fill-gold-900 stroke-gold-600" strokeWidth="2" />
          <path d="M126 67 C132 74 131 83 126 83 C121 83 120 74 126 67 Z" className="animate-flame fill-yule-lamp [transform-box:fill-box] [transform-origin:50%_100%] motion-reduce:animate-none" />
          <rect x="114" y="87" width="24" height="5" rx="2" className="fill-gold-600" />
        </g>
      </g>
    </svg>
  );
}
