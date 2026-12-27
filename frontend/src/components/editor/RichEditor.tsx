import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { Loader2 } from '@/components/icons';
import { ApiError } from '@/services/http';
import { EditorBridge } from './bridge';
import { LESSON_INSERTS } from './inserts';
import { SlashMenuExtension, type SlashState } from './extensions/slash';
import { screenExtensions } from './screenExtensions';
import SlashMenu from './SlashMenu';
import Toolbar from './Toolbar';

export interface RichEditorProps {
  /** Markdown. */
  value: string;
  onChange: (markdown: string) => void;
  label: string;
  placeholder?: string;
  /** Sends a picture and returns the address to keep in the text. Without it, no picture can be added. */
  uploadImage?: (file: File) => Promise<string>;
  resolveImage?: (src: string) => string;
  /** Short answers and notes: the toolbar shows only while writing. */
  compact?: boolean;
  /** A candidate's answer: plain formatting and code only, no frames, pictures or insert menu. */
  answer?: boolean;
  /** The text must be typed: pasting and dropping are refused. */
  pasteBlocked?: boolean;
  /** Whether the text can hold checkbox lists; articles cannot. */
  tasks?: boolean;
  /** A lesson's body: it can also hold videos. */
  lesson?: boolean;
  /** No frame of its own: the page around is the sheet. */
  bare?: boolean;
  /** The longest text the server keeps, counted as stored. */
  maxLength?: number;
}

export default function RichEditor({ value, onChange, label, placeholder = 'Écris, ou tape / pour insérer…', uploadImage, resolveImage, compact = false, maxLength, answer = false, pasteBlocked = false, tasks = true, bare = false, lesson = false }: RichEditorProps) {
  const [focused, setFocused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [slash, setSlash] = useState<SlashState>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [bridge] = useState(() => new EditorBridge());
  // The last text exchanged with the parent, to tell its own changes from ours.
  const exchanged = useRef(value);
  const latest = useRef({ onChange, uploadImage, pasteBlocked });
  useEffect(() => { latest.current = { onChange, uploadImage, pasteBlocked }; });
  useEffect(() => bridge.handleImages(() => {
    if (latest.current.uploadImage) fileRef.current?.click();
    else setError('Les images ne sont pas disponibles dans ce champ.');
  }), [bridge]);

  const editor = useEditor({
    extensions: [
      ...screenExtensions(placeholder, resolveImage, false, lesson),
      ...(answer ? [] : [SlashMenuExtension.configure({ onState: setSlash, onKey: bridge.onKey, pickImage: bridge.pickImage, exclude: [...(tasks ? [] : ['tasks']), ...(lesson ? [] : LESSON_INSERTS.map((insert) => insert.id))] })]),
    ],
    content: value,
    contentType: 'markdown',
    editorProps: {
      attributes: { class: 'rich-text focus:outline-none', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label, lang: 'fr' },
      handlePaste: (_view, event) => refused() || takeImage(event.clipboardData?.files),
      // Moving text inside the field is writing; anything coming from outside is pasting.
      handleDrop: (_view, event, _slice, moved) => (!moved && refused()) || takeImage((event as DragEvent).dataTransfer?.files),
    },
    onUpdate: ({ editor: current }) => {
      setError('');
      const markdown = current.getMarkdown().trim();
      exchanged.current = markdown;
      latest.current.onChange(markdown);
    },
  });

  function refused(): boolean {
    if (!latest.current.pasteBlocked) return false;
    setError('Le collage est désactivé pour cette réponse : saisis-la.');
    return true;
  }

  function takeImage(files: FileList | undefined | null): boolean {
    const file = Array.from(files ?? []).find((item) => item.type.startsWith('image/'));
    if (!file) return false;
    void upload(file);
    return true;
  }

  async function upload(file: File) {
    const send = latest.current.uploadImage;
    if (!send) { setError('Les images ne sont pas disponibles dans ce champ.'); return; }
    setUploading(true);
    setError('');
    try {
      const src = await send(file);
      editor?.chain().focus().setImage({ src }).run();
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'L’envoi de l’image a échoué. Réessaie.');
    } finally {
      setUploading(false);
    }
  }

  useEffect(() => {
    if (!editor || value === exchanged.current) return;
    exchanged.current = value;
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (!expanded) return;
    const leave = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [expanded]);

  if (!editor) return null;
  const toolbar = !compact || focused || expanded;

  return (
    <div
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
      className={expanded ? 'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-page [--editor-top:0px]' : bare ? '' : 'rounded-lg border border-line bg-noir-900 focus-within:border-gold-400'}
    >
      {toolbar && <Toolbar editor={editor} answer={answer} tasks={tasks} lesson={lesson} pickImage={bridge.pickImage} expanded={expanded} onToggleExpanded={() => setExpanded((open) => !open)} />}
      <EditorContent editor={editor} className={expanded ? 'mx-auto w-full max-w-[46rem] flex-1 px-5 py-8 [&>.rich-text]:min-h-full' : `px-4 py-3 ${answer ? '[&>.rich-text]:min-h-28' : compact ? '[&>.rich-text]:min-h-12' : '[&>.rich-text]:min-h-32'}`} />
      <SlashMenu state={slash} bridge={bridge} />
      {maxLength && value.length > maxLength * 0.8 && (
        <p role="status" className={`px-4 pb-2 text-right text-xs tabular-nums ${value.length > maxLength ? 'text-error-ink' : 'text-t4'}`}>
          {value.length.toLocaleString('fr-FR')} / {maxLength.toLocaleString('fr-FR')} caractères{value.length > maxLength ? ' : trop long, l’enregistrement sera refusé' : ''}
        </p>
      )}
      {uploading && <p role="status" className="flex items-center gap-2 px-4 pb-2 text-xs text-t3"><Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden />Envoi de l’image…</p>}
      {error && <p role="alert" className="px-4 pb-2 text-sm text-error-ink">{error}</p>}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" tabIndex={-1} aria-hidden
        onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ''; }} />
    </div>
  );
}
