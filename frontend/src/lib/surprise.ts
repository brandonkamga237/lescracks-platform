import { matches } from '@/lib/matches';
import type { SurpriseItem, SurpriseKind, SurpriseStatus } from '@/services/types';

export const KIND_LABELS: Record<SurpriseKind, string> = {
  BOOK: 'Livre',
  GUIDE: 'Guide',
  DOCUMENT: 'Document',
  COURSE_MATERIAL: 'Support de cours',
  OTHER: 'Autre',
};

export const LANGUAGE_LABELS = { fr: 'Français', en: 'Anglais' } as const;

/** Milliseconds until the next change of phase when the server answered; nothing follows the end. */
export function untilNextPhase({ phase, now, opensAt, closesAt }: SurpriseStatus): number {
  if (phase === 'AFTER') return 0;
  return Math.max(0, Date.parse(phase === 'BEFORE' ? opensAt : closesAt) - Date.parse(now));
}

export interface TimeLeft { days: number; hours: number; minutes: number; seconds: number }

/** Rounded up to the second, so that zero is only ever shown once it is over. */
export function timeLeft(milliseconds: number): TimeLeft {
  const total = Math.max(0, Math.ceil(milliseconds / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 };
}

/** « 3 h 20 », « 12 min » : how long is left, said the way one would say it. */
export function spokenTimeLeft(milliseconds: number): string {
  const { days, hours, minutes } = timeLeft(milliseconds);
  if (days > 0) return `${days} j ${hours} h`;
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, '0')}`;
  return minutes > 0 ? `${minutes} min` : 'moins d’une minute';
}

const LAST_HOUR = 3600 * 1000;

const WAITING_LINES = ['Quelque chose se prépare.', 'Une surprise approche.', 'Il marche depuis un moment déjà.', 'Garde un œil par ici.'];

/** What the countdown says. It never tells what is coming. */
export function waitingLine(milliseconds: number, turn: number): string {
  return milliseconds <= LAST_HOUR ? 'Le moment approche.' : WAITING_LINES[turn % WAITING_LINES.length];
}

export function fileSize(bytes: number): string {
  const mega = bytes / 1024 / 1024;
  if (mega >= 1024) return `${(mega / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`;
  if (mega >= 1) return `${mega.toLocaleString('fr-FR', { maximumFractionDigits: mega >= 10 ? 0 : 1 })} Mo`;
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export interface SurpriseFilter {
  domain?: string;
  kind?: SurpriseKind;
  search: string;
}

export function filterItems(items: SurpriseItem[], { domain, kind, search }: SurpriseFilter): SurpriseItem[] {
  return items.filter((item) => (!domain || item.domain === domain) && (!kind || item.kind === kind)
    && matches(search, item.title, item.author, item.description, item.domain, KIND_LABELS[item.kind]));
}

export interface Shelf { domain: string; items: SurpriseItem[] }

/** One shelf per domain, in the order the team gave the items. */
export function shelvesOf(items: SurpriseItem[]): Shelf[] {
  const shelves = new Map<string, SurpriseItem[]>();
  for (const item of items) {
    const domain = item.domain ?? 'Le reste';
    shelves.set(domain, [...(shelves.get(domain) ?? []), item]);
  }
  return [...shelves].map(([domain, held]) => ({ domain, items: held }));
}

export interface ShelfPage { columns: number; rows: number; /** Width of a cover, in pixels. */ card: number; gap: number }

/**
 * How many gifts fit in the room left on the screen, and how large: the collection turns pages and
 * never scrolls. As few rows as the gifts need, so that a small collection gets large covers.
 */
export function shelfPage(width: number, height: number, count: number): ShelfPage {
  const phone = width < 640;
  const gap = phone ? 12 : 24;
  const caption = phone ? 58 : 70;
  const smallest = phone ? 92 : 150;
  const most = Math.max(1, Math.floor((height + gap) / ((smallest * 4) / 3 + caption + gap)));
  const tall = (rows: number) => (((height - (rows - 1) * gap) / rows - caption) * 3) / 4;
  for (let rows = 1; rows <= most; rows += 1) {
    const columns = Math.ceil(count / rows);
    const card = Math.floor(Math.min(tall(rows), (width - (columns - 1) * gap) / columns, 280));
    if (card >= smallest * 1.2) return { columns: Math.floor((width + gap) / (card + gap)), rows, card, gap };
  }
  // The height decides how large a cover can be; one more column is squeezed in when it nearly fits.
  const largest = Math.max(48, Math.min(tall(most), (width - gap) / 2, 280));
  const fits = (width + gap) / (largest + gap);
  const squeezed = (width + gap) / Math.ceil(fits) - gap;
  const more = fits % 1 > 0.35 && squeezed >= smallest;
  return { columns: Math.max(1, more ? Math.ceil(fits) : Math.floor(fits)), rows: most, card: Math.floor(more ? squeezed : largest), gap };
}
