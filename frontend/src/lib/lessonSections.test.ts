import { describe, expect, it } from 'vitest';

import { lessonSections, levelHeadings } from './lessonSections';

describe('the sections of a lesson', () => {
  it('draws the highest titles as sections, whatever level they were written at', () => {
    expect(levelHeadings('### Un\n#### Détail\n##### Encore')).toBe('## Un\n### Détail\n### Encore');
    expect(levelHeadings('## Un\n### Détail')).toBe('## Un\n### Détail');
  });

  it('leaves the comments of a code and the titles of a panel alone', () => {
    const text = '### Un\n```bash\n# commentaire\n```\n:::steps\n+++ a\n## Dedans\n:::';
    expect(levelHeadings(text)).toBe(text.replace('### Un', '## Un'));
  });

  it('lists the sections with one address each', () => {
    expect(lessonSections('## :icon[code] Le `code`\n### Le détail\n## Le code')).toEqual([{ id: 'le-code', title: 'Le code' }, { id: 'le-code-2', title: 'Le code' }]);
  });
});
