export interface Named {
  name: string;
}

export interface VariantDraft<T extends Named> {
  label: string;
  archive: T | null;
  answers: T | null;
}

export interface Pairing<T extends Named> {
  drafts: Array<VariantDraft<T>>;
  /** Files that could not be placed, each with the reason to show. */
  problems: string[];
}

const ANSWERS_EXTENSION = /\.json$/i;

/** The name without its extension, so that `boutique-101.tar.gz` and `reponses-101.json` both give a stem ending in 101. */
function stemOf(name: string): string {
  return name.replace(/\.(tar\.(gz|bz2|xz)|[^./\\]+)$/i, '');
}

/** The label is what follows the last dash or underscore of the stem: `boutique-101.tar.gz` is variant `101`. */
export function labelOf(name: string): string {
  const stem = stemOf(name.split(/[\\/]/).pop() ?? name);
  const cut = Math.max(stem.lastIndexOf('-'), stem.lastIndexOf('_'));
  return (cut >= 0 ? stem.slice(cut + 1) : stem).trim();
}

/** Pairs each dropped archive with the answers file that carries the same label. */
export function pairVariants<T extends Named>(files: T[]): Pairing<T> {
  const byLabel = new Map<string, VariantDraft<T>>();
  const problems: string[] = [];

  for (const file of files) {
    const label = labelOf(file.name);
    if (!label) {
      problems.push(`${file.name} : aucun numéro de variante dans le nom.`);
      continue;
    }
    const draft = byLabel.get(label) ?? { label, archive: null, answers: null };
    const slot = ANSWERS_EXTENSION.test(file.name) ? 'answers' : 'archive';
    if (draft[slot]) {
      problems.push(`${file.name} : la variante ${label} a déjà ${slot === 'answers' ? 'un fichier de réponses' : 'une archive'} (${draft[slot]!.name}).`);
      continue;
    }
    draft[slot] = file;
    byLabel.set(label, draft);
  }

  const drafts = [...byLabel.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr', { numeric: true }));
  return { drafts, problems };
}

/** The answers file as the API wants it: an object of non-empty texts. Returns the reason when it is not. */
export function readAnswers(text: string): { answers: Record<string, string> } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: 'ce fichier n’est pas du JSON valide.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { error: 'les réponses doivent former un objet, par exemple {"commit_bug": "a1b2c3d4e5"}.' };
  const answers: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value !== 'string') return { error: `la réponse « ${key} » doit être un texte.` };
    answers[key] = value;
  }
  return { answers };
}
