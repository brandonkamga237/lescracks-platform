import { useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';

export default function ImageView({ node, updateAttributes, editor, extension, selected }: NodeViewProps) {
  const [zoomed, setZoomed] = useState(false);
  const resolve = (extension.options as { resolve?: (src: string) => string }).resolve;
  const src = resolve ? resolve(node.attrs.src as string) : (node.attrs.src as string);
  const alt = (node.attrs.alt as string | null) ?? '';
  const caption = (node.attrs.title as string | null) ?? '';
  const field = 'w-full rounded border border-line bg-transparent px-2.5 py-1.5 text-sm text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none';

  return (
    <NodeViewWrapper as="figure" className="my-5">
      {editor.isEditable ? (
        <img src={src} alt={alt} className={`mx-auto max-h-[28rem] rounded-lg ${selected ? 'ring-2 ring-gold-400' : ''}`} draggable data-drag-handle />
      ) : (
        <button type="button" onClick={() => setZoomed(true)} aria-label={`Agrandir : ${alt || 'image'}`} className="mx-auto block cursor-zoom-in">
          <img src={src} alt={alt} className="max-h-[28rem] rounded-lg" />
        </button>
      )}
      {editor.isEditable ? (
        <div contentEditable={false} className="mx-auto mt-2 grid max-w-xl gap-2 sm:grid-cols-2">
          <input value={caption} onChange={(event) => updateAttributes({ title: event.target.value.replace(/"/g, '’') })} placeholder="Légende (facultative)" aria-label="Légende" className={field} />
          <input value={alt} onChange={(event) => updateAttributes({ alt: event.target.value.replace(/[[\]]/g, '') })} placeholder="Description pour les lecteurs d’écran" aria-label="Description de l’image" className={field} />
        </div>
      ) : caption && <figcaption className="mt-2 text-center text-sm text-t3">{caption}</figcaption>}
      {zoomed && (
        <Dialog open onOpenChange={setZoomed}>
          <DialogContent className="max-h-[94dvh] max-w-[96vw] overflow-auto">
            <DialogTitle className="sr-only">{alt || 'Image'}</DialogTitle>
            <img src={src} alt={alt} className="mx-auto h-auto max-w-full" />
          </DialogContent>
        </Dialog>
      )}
    </NodeViewWrapper>
  );
}
