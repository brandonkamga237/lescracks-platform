import type { CourseRating } from '@/services/types';

export const MAX_STARS = 5;

/** A course starts at five stars; its members' average takes over with the first rating. */
export const starsOf = (rating: CourseRating) => rating.average ?? MAX_STARS;

export const formatStars = (stars: number) => stars.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** The words beside the stars. A course nobody rated is said to be new, never credited with a figure. */
export function ratingText(rating: CourseRating): string {
  if (rating.average === null) return 'Nouveau';
  return `${formatStars(rating.average)} (${rating.count} avis)`;
}

/** Thirty days up to today, with a zero where nobody came: a gap in the data would draw a slope. */
export function fillDays(days: Array<{ date: string; people: number }>, today: Date, length = 30): Array<{ date: string; people: number }> {
  const known = new Map(days.map((day) => [day.date, day.people]));
  return Array.from({ length }, (_, index) => {
    const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - (length - 1 - index))).toISOString().slice(0, 10);
    return { date, people: known.get(date) ?? 0 };
  });
}
