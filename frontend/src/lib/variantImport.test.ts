import { describe, expect, it } from 'vitest';
import { labelOf, pairVariants, readAnswers } from './variantImport';

const file = (name: string) => ({ name });

describe('labelOf', () => {
  it('takes what follows the last dash or underscore of the name without its extension', () => {
    expect(labelOf('boutique-101.tar.gz')).toBe('101');
    expect(labelOf('reponses-101.json')).toBe('101');
    expect(labelOf('reponses_7.json')).toBe('7');
    expect(labelOf('C:\\dossier\\boutique-12.zip')).toBe('12');
  });

  it('uses the whole stem when there is no separator', () => {
    expect(labelOf('101.tar.gz')).toBe('101');
    expect(labelOf('alpha.json')).toBe('alpha');
  });
});

describe('pairVariants', () => {
  it('pairs an archive with its answers and orders the variants by number', () => {
    const { drafts, problems } = pairVariants([
      file('reponses-102.json'), file('boutique-102.tar.gz'), file('boutique-101.tar.gz'), file('reponses-101.json'), file('boutique-9.tar.gz'),
    ]);

    expect(problems).toEqual([]);
    expect(drafts.map((draft) => draft.label)).toEqual(['9', '101', '102']);
    expect(drafts[1]).toMatchObject({ archive: file('boutique-101.tar.gz'), answers: file('reponses-101.json') });
    expect(drafts[0].answers).toBeNull();
  });

  it('refuses a second file for the same slot, and names it', () => {
    const { drafts, problems } = pairVariants([file('boutique-1.tar.gz'), file('depot-1.tar.gz')]);

    expect(drafts).toHaveLength(1);
    expect(drafts[0].archive).toEqual(file('boutique-1.tar.gz'));
    expect(problems[0]).toContain('depot-1.tar.gz');
  });

  it('reports a file whose name carries no label', () => {
    expect(pairVariants([file('-.json')]).problems).toHaveLength(1);
  });
});

describe('readAnswers', () => {
  it('accepts an object of texts', () => {
    expect(readAnswers('{"commit_bug":"a1b2c3d4e5"}')).toEqual({ answers: { commit_bug: 'a1b2c3d4e5' } });
  });

  it('says why a file does not fit', () => {
    expect(readAnswers('nope')).toHaveProperty('error');
    expect(readAnswers('[1]')).toHaveProperty('error');
    expect(readAnswers('{"a":3}')).toEqual({ error: 'la réponse « a » doit être un texte.' });
  });
});
