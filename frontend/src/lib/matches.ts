const fold = (text: string) => text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Whether every word looked for is in one of these texts, whatever the case and the accents. */
export function matches(search: string, ...texts: Array<string | null | undefined>): boolean {
  const held = fold(texts.filter(Boolean).join(' '));
  return fold(search).split(/\s+/).every((word) => held.includes(word));
}
