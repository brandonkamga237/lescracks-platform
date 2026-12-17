import { useEffect, useMemo } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { screenExtensions } from './screenExtensions';

interface RichTextProps {
  /** Markdown. */
  value: string;
  resolveImage?: (src: string) => string;
  className?: string;
}

/** A rich text as its reader gets it: the editor itself with writing turned off, so nothing differs. */
export default function RichText({ value, resolveImage, className = '' }: RichTextProps) {
  const extensions = useMemo(() => screenExtensions(undefined, resolveImage, true), [resolveImage]);
  const editor = useEditor({
    extensions,
    content: value,
    contentType: 'markdown',
    editable: false,
    editorProps: { attributes: { class: 'rich-text' } },
  });

  useEffect(() => {
    editor?.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
  }, [editor, value]);

  return <EditorContent editor={editor} className={className} />;
}
