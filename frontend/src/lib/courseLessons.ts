import type { LessonKind } from '@/services/types';

export const LESSON_KINDS: Array<[LessonKind, string]> = [['READING', 'Lecture'], ['VIDEO', 'Vidéo'], ['EXERCISE', 'Exercice']];

export const kindLabel = (kind: LessonKind) => LESSON_KINDS.find(([value]) => value === kind)?.[1] ?? kind;

/** The order of ids once the one at `from` has moved to `to`; the list itself when the move leads nowhere. */
export function moved<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
