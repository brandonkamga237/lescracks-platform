/** What deleting a course takes along, said before it happens. */
export function courseDeletionText(title: string, lessons: number): string {
  const along = lessons > 0 ? ` avec ${lessons > 1 ? `ses ${lessons} leçons` : 'sa leçon'} et la progression des membres` : '';
  return `« ${title || 'Sans titre'} » sera supprimé${along}. C’est définitif. Télécharge une copie avant si tu veux garder le texte.`;
}
