// @vitest-environment jsdom
import { Editor, type JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { richExtensions } from '.';

function open(markdown: string) {
  return new Editor({ extensions: richExtensions(), content: markdown, contentType: 'markdown' });
}

/** What is stored after opening a text and saving it untouched. */
const roundTrip = (markdown: string) => open(markdown).getMarkdown().trim();

function written(text: string) {
  const doc: JSONContent = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
  return new Editor({ extensions: richExtensions(), content: doc }).getMarkdown().trim();
}

describe('rich text kept as Markdown', () => {
  it.each([
    '## Une section',
    'Du **gras**, de l’*italique*, du ~~barré~~ et du `code`.',
    '==important== puis =={red}interdit== puis =={green}attendu== et =={blue}info==',
    '[la documentation](https://example.org/page)',
    '- un\n- deux',
    '1. un\n2. deux',
    '- [ ] à faire\n- [x] fait',
    '> Une citation',
    '```bash\nls -la | grep "a*b" && echo $HOME\n```',
    '```mermaid\ngraph LR\n  A --> B\n```',
    '![Un schéma](exam-image:abc.png "La légende")',
    '> [!WARNING]\n> Ne supprimez rien.',
    '> [!REMINDER]\n> Premier paragraphe.\n>\n> - puis une liste',
    '> [!CONTEXT]\n> Avec du ==surlignage==.\n\nEt la suite.',
    ':::question q1\nQue fait `git stash` ?\n\n( ) Supprime\n(x) Met de côté\n> Le travail reste.\n:::',
    ':::question q2\nLesquelles ?\n\n[x] a\n[ ] b\n[x] c\n> Parce que.\n>\n> Et aussi.\n:::\n\nAprès.',
    ':::question q3\n```bash\n:::\ngit stash\n```\n\n- une liste\n\n( ) a\n(x) b\n> Oui.\n:::',
    '::video[Installer Git](https://youtu.be/dQw4w9WgXcQ)',
    'Avant.\n\n::video[](https://www.youtube.com/watch?v=dQw4w9WgXcQ)\n\nAprès.',
    '::question[stash1]',
    'Avant.\n\n::question[stash1]\n\n::question[revert-2]\n\nAprès.',
    '## :icon[warning] Pourquoi c’est un problème\n\nUn :icon[check] dans la phrase.',
    '```java Caisse.java {4-6,9}\nclass Caisse {}\n```',
    '```text Résultat\n12.7\n```',
    ':::files\n+++ Note.java\n```java\nrecord Note() {}\n```\n+++ Main.java\n```java\nclass Main {}\n```\n:::',
    ':::compare\n+++ Avant\nDu texte.\n+++ Après\n- une liste\n:::\n\nAprès.',
    ':::steps\n+++ Chercher\nUn paragraphe.\n\n:::files\n+++ A.java\n```java\n+++ :::\n:::\n```\n:::\n\nSuite.\n+++ Écrire\nFin.\n:::',
    ':::reveal\n+++ Voir la réponse\nLa voici.\n:::',
    ':::trace\n```java\nint x = 1;\n```\n+++ 1 | x = 1\n`x` existe.\n:::',
  ])('gives back %j unchanged', (markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
  });

  it('keeps a table, cells and header', () => {
    const stored = roundTrip('| Droit | Valeur |\n| --- | --- |\n| lecture | 4 |');
    expect(stored).toContain('| Droit');
    expect(stored).toContain('| lecture');
    expect(roundTrip(stored)).toBe(stored);
  });

  it.each([
    'La balise <div> sert à grouper.',
    'Une List<String> et <script>alert(1)</script> restent écrits.',
    '<!-- ceci aussi -->',
  ])('keeps the tags written in %j as text', (markdown) => {
    expect(open(markdown).getText()).toBe(markdown);
    expect(open(roundTrip(markdown)).getText()).toBe(markdown);
  });

  it('reads a video line into a video node with its address and title', () => {
    const [node] = open('::video[Installer Git](https://youtu.be/dQw4w9WgXcQ)').getJSON().content!;
    expect(node.type).toBe('video');
    expect(node.attrs).toMatchObject({ url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Installer Git' });
  });

  it.each([
    '::video[x](javascript:alert(1))',
    '::video[x](ftp://example.org/a.mp4)',
  ])('does not turn %j into a video', (markdown) => {
    expect(open(markdown).getJSON().content!.some((node) => node.type === 'video' && node.attrs?.url)).toBe(false);
  });

  it('reads a question reference into a node with its key, and not a block of the editor', () => {
    const [node] = open('::question[stash1]').getJSON().content!;
    expect(node.type).toBe('questionRef');
    expect(node.attrs).toMatchObject({ key: 'stash1' });
    expect(open(':::question q1\nQ ?\n\n( ) a\n(x) b\n> Parce que.\n:::').getJSON().content![0].type).toBe('question');
  });

  it('reads a question into a node with its key, form, answers and explanation', () => {
    const [node] = open(':::question q2\nLesquelles ?\n\n[x] a\n[ ] b\n> Parce que.\n:::').getJSON().content!;
    expect(node.type).toBe('question');
    expect(node.attrs).toMatchObject({ key: 'q2', form: 'MULTIPLE', explanation: 'Parce que.' });
    expect(node.attrs?.options).toEqual([{ text: 'a', correct: true }, { text: 'b', correct: false }]);
    expect((node.content as JSONContent[])[0].content?.[0].text).toBe('Lesquelles ?');
  });

  it('keeps a code fence of the statement whole, even one that shows the closing line', () => {
    const [node] = open(':::question q3\n```bash\n:::\ngit stash\n```\n\n( ) a\n(x) b\n> Oui.\n:::').getJSON().content!;
    expect((node.content as JSONContent[])[0].type).toBe('codeBlock');
    expect(node.attrs?.options).toHaveLength(2);
  });

  it('reads a frame into a callout node with its tone', () => {
    const [node] = open('> [!ATTENTION]\n> Piège').getJSON().content!;
    expect(node.type).toBe('callout');
    expect(node.attrs?.tone).toBe('warning');
  });

  it.each([
    'Le fichier mon_script_final.sh',
    'Cherchez dans ~/projet',
    'Si x == 1 alors rien',
    'Un tableau a[0] et a < b && c > d',
    'R&D, à 100 %',
  ])('adds no escape to %j', (text) => {
    expect(written(text)).toBe(text);
  });

  it.each([
    'des *.log et des *.tmp',
    'un _mot_ entre tirets bas',
    '~/a puis ~/b',
    'x==1 puis y==2',
    'la balise <div> & l’entité &amp;',
    '# pas un titre',
    '1. pas une liste',
    'pas [un lien](ici)',
  ])('keeps %j as typed after saving and reopening', (text) => {
    expect(open(written(text)).getText()).toBe(text);
  });
});
