import { describe, expect, it } from 'vitest';

import { markedLines, readCodeInfo, readPanels, readTraceStep, writeCodeInfo } from './panelText';

describe('blocks of panels', () => {
  it('leaves an unclosed block as text', () => {
    expect(readPanels(':::steps\n+++ Un\nTexte')).toBeNull();
  });

  it('keeps an inner block, and the marks written in a code, inside their panel', () => {
    const read = readPanels(':::steps\n+++ Un\n:::files\n+++ A\na\n:::\n```\n+++ non\n:::\n```\n+++ Deux\nb\n:::\nSuite');
    expect(read?.panels.map((panel) => panel.title)).toEqual(['Un', 'Deux']);
    expect(read?.panels[0].body).toContain('+++ A');
    expect(read?.raw.endsWith('b\n:::\n')).toBe(true);
  });

  it('reads the lines, the values and the output of a step', () => {
    expect(readTraceStep('4-5 | largeur = 5 ; forme = Rectangle(5, 4) | Aire : 20')).toEqual({
      from: 4, to: 5, output: 'Aire : 20', values: [{ name: 'largeur', value: '5' }, { name: 'forme', value: 'Rectangle(5, 4)' }],
    });
    expect(readTraceStep('')).toEqual({ from: 0, to: 0, output: '', values: [] });
  });

  it('reads the file name and the lines after a language', () => {
    expect(readCodeInfo('java Caisse.java {4-6, 9}')).toEqual({ language: 'java', title: 'Caisse.java', marked: '4-6,9' });
    expect(writeCodeInfo({ language: null, title: 'Résultat', marked: '' })).toBe('text Résultat');
    expect(markedLines('4-6,9,0,8-2')).toEqual([{ from: 4, to: 6 }, { from: 9, to: 9 }]);
  });
});
