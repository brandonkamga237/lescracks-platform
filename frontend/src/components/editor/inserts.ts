import type { Editor } from '@tiptap/core';
import {
  Code, FileCode2, Heading2, Heading3, ImagePlus, List, ListOrdered, ListTodo, Minus, Network, Quote, Table, Terminal, Video, HelpCircle,
  type IconType,
} from '@/components/icons';
import { CALLOUTS, CALLOUT_TONES } from '@/lib/callouts';

export interface Insert {
  id: string;
  label: string;
  hint: string;
  icon: IconType;
  ink?: string;
  /** Other words someone may type to find it. */
  words: string;
  run: (editor: Editor, pickImage: () => void) => void;
}

const DIAGRAM = 'graph LR\n  Utilisateur --> Serveur\n  Serveur --> Base[(Base de données)]';

function codeBlock(editor: Editor, language: string | null, text = '') {
  editor.chain().focus().insertContent({ type: 'codeBlock', attrs: { language }, content: text ? [{ type: 'text', text }] : [] }).run();
}

export const CALLOUT_INSERTS: Insert[] = CALLOUT_TONES.map((tone) => ({
  id: tone,
  label: CALLOUTS[tone].label,
  hint: 'Encadré',
  icon: CALLOUTS[tone].icon,
  ink: CALLOUTS[tone].ink,
  words: `encadré ${CALLOUTS[tone].mark}`,
  run: (editor) => { editor.chain().focus().setCallout(tone).run(); },
}));

export const BLOCK_INSERTS: Insert[] = [
  { id: 'code', label: 'Code', hint: 'Coloré, avec bouton copier', icon: FileCode2, words: 'bloc programme python java', run: (editor) => codeBlock(editor, null) },
  { id: 'terminal', label: 'Terminal', hint: 'Commandes à copier', icon: Terminal, words: 'bash shell commande', run: (editor) => codeBlock(editor, 'bash') },
  { id: 'table', label: 'Tableau', hint: 'Trois colonnes pour commencer', icon: Table, words: 'colonnes lignes données', run: (editor) => { editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); } },
  { id: 'diagram', label: 'Schéma', hint: 'Dessiné à partir d’un texte', icon: Network, words: 'diagramme architecture réseau mermaid', run: (editor) => codeBlock(editor, 'mermaid', DIAGRAM) },
  { id: 'image', label: 'Image', hint: 'Envoyée, collée ou glissée', icon: ImagePlus, words: 'photo capture', run: (_editor, pickImage) => pickImage() },
  { id: 'divider', label: 'Séparateur', hint: 'Une ligne', icon: Minus, words: 'trait ligne', run: (editor) => { editor.chain().focus().setHorizontalRule().run(); } },
];

/** Blocks only a lesson can hold. */
export const LESSON_INSERTS: Insert[] = [
  { id: 'video', label: 'Vidéo', hint: 'Lue dans la page', icon: Video, words: 'youtube film lecteur', run: (editor) => { editor.chain().focus().insertVideo().run(); } },
  { id: 'question', label: 'Question', hint: 'À choix multiple, corrigée par la plateforme', icon: HelpCircle, words: 'qcm quiz réponse test', run: (editor) => { editor.chain().focus().insertQuestion().run(); } },
];

/** What the « / » menu offers on an empty line. */
export const SLASH_INSERTS: Insert[] = [
  { id: 'h2', label: 'Titre', hint: 'Une section', icon: Heading2, words: 'intertitre section', run: (editor) => { editor.chain().focus().setHeading({ level: 2 }).run(); } },
  { id: 'h3', label: 'Sous-titre', hint: 'Une sous-section', icon: Heading3, words: 'intertitre', run: (editor) => { editor.chain().focus().setHeading({ level: 3 }).run(); } },
  { id: 'bullets', label: 'Liste à puces', hint: 'Une ligne par élément', icon: List, words: 'puces', run: (editor) => { editor.chain().focus().toggleBulletList().run(); } },
  { id: 'numbers', label: 'Liste numérotée', hint: 'Des étapes dans l’ordre', icon: ListOrdered, words: 'étapes numéros', run: (editor) => { editor.chain().focus().toggleOrderedList().run(); } },
  { id: 'tasks', label: 'Liste à cocher', hint: 'Des choses à faire', icon: ListTodo, words: 'tâches cases', run: (editor) => { editor.chain().focus().toggleTaskList().run(); } },
  { id: 'quote', label: 'Citation', hint: 'Un passage mis en avant', icon: Quote, words: 'citer', run: (editor) => { editor.chain().focus().toggleBlockquote().run(); } },
  ...BLOCK_INSERTS,
  ...LESSON_INSERTS,
  ...CALLOUT_INSERTS,
  { id: 'inline-code', label: 'Code dans la phrase', hint: 'Un nom de fichier, une commande', icon: Code, words: 'mot', run: (editor) => { editor.chain().focus().toggleCode().run(); } },
];

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function findInserts(query: string): Insert[] {
  const wanted = plain(query);
  return SLASH_INSERTS.filter((insert) => plain(`${insert.label} ${insert.words}`).includes(wanted));
}
