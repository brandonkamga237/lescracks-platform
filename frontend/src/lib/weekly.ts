import type { WeeklyMetric } from '@/services/types';

/** « 2 à 9 », once enough weeks say what usual is. */
export function usualText({ low, high }: WeeklyMetric) {
  return low === null || high === null ? '—' : `${low.toLocaleString('fr-FR')} à ${high.toLocaleString('fr-FR')}`;
}

/** « 42 % », from a share between 0 and 1. */
export const percent = (share: number) => `${Math.round(share * 100)} %`;
