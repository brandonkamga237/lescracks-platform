import { Star } from '@/components/icons';
import { MAX_STARS, formatStars, ratingText, starsOf } from '@/lib/courseRating';
import { cn } from '@/lib/utils';
import type { CourseRating } from '@/services/types';

const ROW = Array.from({ length: MAX_STARS }, (_, index) => index);

/** Five stars filled up to a value, halves and tenths included. */
export function StarRow({ value, className }: { value: number; className?: string }) {
  const stars = (tone: string) => <span className={cn('flex w-max gap-0.5', tone)}>{ROW.map((index) => <Star key={index} className="h-[1.05em] w-[1.05em] shrink-0 [&_path]:fill-current" />)}</span>;
  return (
    <span aria-hidden="true" className={cn('relative inline-block align-[-0.15em]', className)}>
      {stars('text-tint/20')}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(value / MAX_STARS) * 100}%` }}>{stars('text-gold-400')}</span>
    </span>
  );
}

/** The rating of a course where it is listed: the stars, then what stands behind them. */
export default function Stars({ rating, className }: { rating: CourseRating; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 tabular-nums', className)}>
      <StarRow value={starsOf(rating)} />
      <span aria-hidden="true">{ratingText(rating)}</span>
      <span className="sr-only">{rating.average === null ? 'Nouveau cours, pas encore d’avis' : `Noté ${formatStars(rating.average)} sur 5, ${rating.count} avis`}</span>
    </span>
  );
}
