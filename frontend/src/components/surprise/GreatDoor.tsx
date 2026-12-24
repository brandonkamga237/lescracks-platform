import { cn } from '@/lib/utils';

interface GreatDoorProps {
  open: boolean;
  /** Light under the door: something is awake behind it. */
  lit: boolean;
}

const LEAF = 'absolute inset-y-0 w-1/2 overflow-hidden bg-gradient-to-b from-yule-wood to-yule-bark transition-transform duration-[2600ms] ease-in-out motion-reduce:transition-none';

/** Half of the door: planks, two iron bands and its ring. The right half is the left one, mirrored. */
function Leaf({ side, open }: { side: 'left' | 'right'; open: boolean }) {
  const left = side === 'left';
  return (
    <div className={cn(LEAF, left ? 'left-0 origin-left rounded-tl-[999px]' : 'right-0 origin-right rounded-tr-[999px]', open && (left ? '[transform:rotateY(-112deg)]' : '[transform:rotateY(112deg)]'))}>
      <div className={cn('absolute inset-0', !left && '-scale-x-100')}>
        {[25, 50, 75].map((x) => <span key={x} className="absolute inset-y-0 w-px bg-yule-night/60" style={{ left: `${x}%` }} />)}
        {['38%', '76%'].map((y) => (
          <span key={y} className="absolute left-0 h-[4.5%] w-[82%] rounded-r-full bg-yule-night/80" style={{ top: y }}>
            {[12, 40, 68].map((x) => <i key={x} className="absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-gold-600" style={{ left: `${x}%` }} />)}
          </span>
        ))}
        <span className="absolute right-[12%] top-[56%] h-[9%] w-[20%] rounded-full border-[3px] border-gold-400" />
        <span className="absolute right-[18%] top-[54.5%] h-2 w-[8%] rounded-full bg-gold-500" />
      </div>
    </div>
  );
}

/** The door the whole event waits for. It fills the height it is given. */
export default function GreatDoor({ open, lit }: GreatDoorProps) {
  return (
    <div aria-hidden="true" className="relative h-full [aspect-ratio:3/4.4] [perspective:1100px]">
      {/* The light that spills around it. */}
      <div className={cn('absolute left-1/2 top-[52%] h-[190%] w-[330%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[opacity,transform] duration-[2600ms] ease-out [background:radial-gradient(closest-side,theme(colors.yule.lamp/0.5),theme(colors.gold.400/0.14)_45%,transparent)] motion-reduce:transition-none',
        open ? 'scale-100 opacity-100' : lit ? 'scale-[0.55] opacity-60' : 'scale-50 opacity-0')} />

      <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible">
        <path d="M-13 446 V150 A163 163 0 0 1 313 150 V446" fill="none" strokeWidth="34" className="stroke-yule-night" />
        <path d="M-13 446 V150 A163 163 0 0 1 313 150 V446" fill="none" strokeWidth="28" strokeDasharray="43 4" className="stroke-yule-haze" />
        <path d="M-13 446 V150 A163 163 0 0 1 313 150 V446" fill="none" strokeWidth="28" strokeDasharray="43 98" strokeDashoffset="20" className="stroke-yule-frost" opacity="0.16" />
        {/* Snow settled on the arch. */}
        <path d="M18 22 C60 -38 118 -52 150 -52 C186 -52 244 -36 282 22 C262 6 250 12 238 -2 C222 -14 204 -10 190 -22 C168 -30 138 -30 120 -24 C100 -18 86 -10 70 0 C52 12 36 8 18 22 Z" className="fill-yule-snow" />
      </svg>

      <div className="absolute inset-0 overflow-hidden rounded-t-[999px] bg-yule-lamp [background-image:radial-gradient(circle_at_50%_70%,theme(colors.gold.50),theme(colors.yule.lamp)_45%,theme(colors.gold.500))]" />
      <Leaf side="left" open={open} />
      <Leaf side="right" open={open} />
      <span className={cn('absolute inset-x-1 -bottom-0.5 h-1 rounded-full bg-yule-lamp transition-opacity duration-1000 [box-shadow:0_0_18px_4px_theme(colors.yule.lamp/0.7)]', lit ? 'opacity-100' : 'opacity-0')} />

      {/* The carpet of light on the snow. */}
      <div className={cn('absolute left-1/2 top-full h-[70%] w-[330%] origin-top -translate-x-1/2 transition-[opacity,transform] delay-500 duration-[2200ms] ease-out [background:linear-gradient(theme(colors.yule.lamp/0.75),transparent)] [clip-path:polygon(36%_0,64%_0,100%_100%,0_100%)] motion-reduce:transition-none',
        open ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0')} />
    </div>
  );
}
