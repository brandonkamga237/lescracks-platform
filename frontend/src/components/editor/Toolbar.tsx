import { useState } from 'react';
import { useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/core';
import {
  Bold, ChevronDown, Code, FileCode2, Heading2, Heading3, Highlighter, Italic, Link2, List, ListOrdered, ListTodo, Maximize2,
  Minimize2, Plus, Quote, Redo2, Strikethrough, Undo2, X, type IconType,
} from '@/components/icons';
import { HIGHLIGHTS } from './extensions/highlight';
import { BLOCK_INSERTS, CALLOUT_INSERTS, LESSON_INSERTS, type Insert } from './inserts';

interface ToolbarProps {
  editor: Editor;
  pickImage: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  answer?: boolean;
  tasks: boolean;
  /** Offers the blocks only a lesson holds. */
  lesson?: boolean;
}

const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
const BUTTON = 'flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded px-2 text-t3 transition-colors hover:bg-noir-700 hover:text-t1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-30';
const ACTIVE = 'bg-noir-700 !text-gold-ink';
// The selection must survive the click on a button.
const keepSelection = (event: React.MouseEvent) => event.preventDefault();

type Menu = 'highlight' | 'callout' | 'insert' | 'link' | null;

export default function Toolbar({ editor, pickImage, expanded, onToggleExpanded, answer = false, tasks, lesson = false }: ToolbarProps) {
  const [menu, setMenu] = useState<Menu>(null);
  const [url, setUrl] = useState('');
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      h2: current.isActive('heading', { level: 2 }),
      h3: current.isActive('heading', { level: 3 }),
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      strike: current.isActive('strike'),
      code: current.isActive('code'),
      link: current.isActive('link'),
      highlight: current.isActive('highlight'),
      bullets: current.isActive('bulletList'),
      numbers: current.isActive('orderedList'),
      tasks: current.isActive('taskList'),
      quote: current.isActive('blockquote'),
      table: current.isActive('table'),
      undo: current.can().undo(),
      redo: current.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  function button(label: string, Icon: IconType, run: () => void, pressed?: boolean, disabled?: boolean) {
    return (
      <button type="button" onMouseDown={keepSelection} onClick={run} title={label} aria-label={label} aria-pressed={pressed} disabled={disabled}
        className={`${BUTTON} ${pressed ? ACTIVE : ''}`}>
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    );
  }

  function opener(name: Exclude<Menu, null>, label: string, Icon: IconType, pressed = false, text?: string) {
    return (
      <button type="button" onMouseDown={keepSelection} onClick={() => setMenu(menu === name ? null : name)} title={label} aria-label={label} aria-expanded={menu === name}
        className={`${BUTTON} ${pressed || menu === name ? ACTIVE : ''}`}>
        <Icon className="h-4 w-4" aria-hidden />
        {text && <span className="hidden text-xs font-medium lg:inline">{text}</span>}
        <ChevronDown className="h-3 w-3" aria-hidden />
      </button>
    );
  }

  function list(inserts: Insert[]) {
    return inserts.map((insert) => (
      <button key={insert.id} type="button" onMouseDown={keepSelection} onClick={() => { setMenu(null); insert.run(editor, pickImage); }}
        className="flex min-h-10 items-center gap-2.5 rounded px-2.5 py-1.5 text-left text-sm text-t2 hover:bg-noir-700 hover:text-t1">
        <insert.icon className={`h-4 w-4 shrink-0 ${insert.ink ?? 'text-t3'}`} aria-hidden />
        <span>{insert.label}</span>
      </button>
    ));
  }

  function openLink() {
    setUrl((editor.getAttributes('link').href as string) ?? 'https://');
    setMenu(menu === 'link' ? null : 'link');
  }

  function applyLink(event: React.FormEvent | React.MouseEvent) {
    event.preventDefault();
    const href = url.trim();
    if (!href || href === 'https://') chain().extendMarkRange('link').unsetLink().run();
    else if (editor.state.selection.empty && !active.link) chain().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    else chain().extendMarkRange('link').setLink({ href }).run();
    setMenu(null);
  }

  const separator = <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;
  const panel = 'flex flex-wrap items-center gap-0.5 border-t border-line-soft px-2 py-1.5';

  return (
    <div role="toolbar" aria-label="Mise en forme" className="sticky top-[var(--editor-top,0px)] z-20 rounded-t-[inherit] border-b border-line-soft bg-noir-800">
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1">
        {button(`Annuler (${MOD}+Z)`, Undo2, () => chain().undo().run(), undefined, !active.undo)}
        {button(`Rétablir (${MOD}+Maj+Z)`, Redo2, () => chain().redo().run(), undefined, !active.redo)}
        {separator}
        {button('Titre', Heading2, () => chain().toggleHeading({ level: 2 }).run(), active.h2)}
        {button('Sous-titre', Heading3, () => chain().toggleHeading({ level: 3 }).run(), active.h3)}
        {separator}
        {button(`Gras (${MOD}+B)`, Bold, () => chain().toggleBold().run(), active.bold)}
        {button(`Italique (${MOD}+I)`, Italic, () => chain().toggleItalic().run(), active.italic)}
        {button('Barré', Strikethrough, () => chain().toggleStrike().run(), active.strike)}
        {button(`Code dans la phrase (${MOD}+E)`, Code, () => chain().toggleCode().run(), active.code)}
        {button('Lien', Link2, openLink, active.link)}
        {opener('highlight', 'Surligner', Highlighter, active.highlight)}
        {separator}
        {button('Liste à puces', List, () => chain().toggleBulletList().run(), active.bullets)}
        {button('Liste numérotée', ListOrdered, () => chain().toggleOrderedList().run(), active.numbers)}
        {tasks && button('Liste à cocher', ListTodo, () => chain().toggleTaskList().run(), active.tasks)}
        {button('Citation', Quote, () => chain().toggleBlockquote().run(), active.quote)}
        {separator}
        {answer ? button('Bloc de code', FileCode2, () => chain().toggleCodeBlock().run()) : (
          <>
            {opener('callout', 'Encadré', CALLOUT_INSERTS[1].icon, false, 'Encadré')}
            {opener('insert', 'Insérer', Plus, false, 'Insérer')}
          </>
        )}
        <span className="ml-auto" />
        {button(expanded ? 'Quitter le plein écran (Échap)' : 'Plein écran', expanded ? Minimize2 : Maximize2, onToggleExpanded)}
      </div>

      {menu === 'highlight' && (
        <div className={panel}>
          {HIGHLIGHTS.map((highlight) => (
            <button key={highlight.label} type="button" onMouseDown={keepSelection} onClick={() => { chain().setHighlight(highlight.color ? { color: highlight.color } : undefined).run(); setMenu(null); }}
              className="inline-flex min-h-9 items-center gap-2 rounded px-2.5 text-sm text-t2 hover:bg-noir-700 hover:text-t1">
              <span aria-hidden className={`h-3.5 w-3.5 rounded-sm ${highlight.swatch}`} />{highlight.label}
            </button>
          ))}
          <button type="button" onMouseDown={keepSelection} onClick={() => { chain().unsetHighlight().run(); setMenu(null); }} className="inline-flex min-h-9 items-center gap-1.5 rounded px-2.5 text-sm text-t3 hover:bg-noir-700 hover:text-t1">
            <X className="h-3.5 w-3.5" aria-hidden />Retirer
          </button>
        </div>
      )}
      {menu === 'callout' && <div className={panel}>{list(CALLOUT_INSERTS)}</div>}
      {menu === 'insert' && <div className={panel}>{list(lesson ? [...BLOCK_INSERTS, ...LESSON_INSERTS] : BLOCK_INSERTS)}</div>}
      {menu === 'link' && (
        <div className={panel}>
          <input autoFocus value={url} onChange={(event) => setUrl(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') applyLink(event); }}
            aria-label="Adresse du lien" className="h-9 min-w-0 flex-1 rounded border border-line bg-transparent px-2.5 text-sm text-t1 focus:border-gold-400 focus:outline-none" />
          <button type="button" onClick={applyLink} className={`${BUTTON} text-sm`}>Valider</button>
          <button type="button" onClick={() => { chain().extendMarkRange('link').unsetLink().run(); setMenu(null); }} className={`${BUTTON} text-sm`}>Retirer</button>
        </div>
      )}
      {active.table && (
        <div className={`${panel} text-xs`}>
          <span className="label px-1">Tableau</span>
          {([
            ['+ Ligne', () => chain().addRowAfter().run()],
            ['+ Colonne', () => chain().addColumnAfter().run()],
            ['− Ligne', () => chain().deleteRow().run()],
            ['− Colonne', () => chain().deleteColumn().run()],
            ['Supprimer le tableau', () => chain().deleteTable().run()],
          ] as const).map(([label, run]) => (
            <button key={label} type="button" onMouseDown={keepSelection} onClick={run} className="min-h-9 rounded px-2.5 text-t2 hover:bg-noir-700 hover:text-t1">{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
