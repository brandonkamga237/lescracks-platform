import { describe, expect, it } from 'vitest';
import { outlineText } from './outlineText';

describe('outlineText', () => {
  it('keeps the words and drops the marks', () => {
    expect(outlineText('## Étape\n\n> [!WARNING]\n> Ne **supprimez** =={red}rien== dans `/etc`')).toBe('Étape Ne supprimez rien dans /etc');
  });

  it('keeps what was typed with an escape', () => {
    expect(outlineText('les \\*.log de mon_dossier')).toBe('les *.log de mon_dossier');
  });

  it('leaves out code blocks and pictures', () => {
    expect(outlineText('Lisez.\n\n```bash\nrm -rf\n```\n\n![schéma](exam-image:x.png)')).toBe('Lisez.');
  });
});
