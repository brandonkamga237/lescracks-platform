/** How many members already sat an exam, said the way one would say it aloud; nothing to say until someone has. */
export function participantsLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? 'Une personne l’a déjà passé' : `${count} personnes l’ont déjà passé`;
}
