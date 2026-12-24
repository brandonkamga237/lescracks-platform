import { useTimeLeft, type SurpriseMoment } from '@/hooks/useSurprise';
import { spokenTimeLeft, timeLeft } from '@/lib/surprise';
import { cn } from '@/lib/utils';

const UNITS = [['days', 'j', 'jours'], ['hours', 'h', 'heures'], ['minutes', 'min', 'minutes'], ['seconds', 's', 'secondes']] as const;

interface CountdownProps {
  moment: SurpriseMoment;
  /** `large` stands alone in the middle of a scene, `line` sits in a line of text. */
  size?: 'line' | 'large';
  className?: string;
}

/** The time left, to the second. Read aloud once, not at every tick. */
export default function Countdown({ moment, size = 'line', className }: CountdownProps) {
  const left = useTimeLeft(moment);
  const time = timeLeft(left);
  const units = UNITS.filter(([unit]) => unit !== 'days' || time.days > 0);
  const large = size === 'large';
  return (
    <span role="timer" aria-label={`Encore ${spokenTimeLeft(left)}`} className={cn('inline-flex tabular-nums', large ? 'gap-5 sm:gap-9' : 'items-baseline gap-2.5', className)}>
      {units.map(([unit, short, long]) => (
        <span key={unit} aria-hidden="true" className={large ? 'flex min-w-[3.25rem] flex-col items-center sm:min-w-[5.5rem]' : 'whitespace-nowrap'}>
          <span className={large ? 'font-display text-[min(3rem,7dvh)] font-medium leading-none tracking-tight sm:text-[min(4.5rem,9dvh)] short:text-4xl' : 'font-semibold'}>{String(time[unit]).padStart(2, '0')}</span>
          <span className={large ? 'mt-[min(0.75rem,1.2dvh)] text-xs text-yule-frost sm:text-sm' : 'ml-0.5 text-[0.85em] opacity-70'}>{large ? long : short}</span>
        </span>
      ))}
    </span>
  );
}
