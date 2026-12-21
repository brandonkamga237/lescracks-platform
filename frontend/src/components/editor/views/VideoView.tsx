import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import VideoPlayer from '@/components/media/VideoPlayer';
import { videoSource } from '@/lib/videoEmbed';

export default function VideoView({ node, updateAttributes, editor, selected }: NodeViewProps) {
  const url = node.attrs.url as string;
  const title = node.attrs.title as string;
  const field = 'w-full rounded border border-line bg-transparent px-2.5 py-1.5 text-sm text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none';
  const playable = url && videoSource(url);

  return (
    <NodeViewWrapper className="my-5">
      {editor.isEditable && (
        <div contentEditable={false} className="mb-2 grid gap-2 sm:grid-cols-[2fr_1fr]">
          <input value={url} onChange={(event) => updateAttributes({ url: event.target.value.replace(/[\s()]/g, '') })} placeholder="Adresse de la vidéo (YouTube…)" aria-label="Adresse de la vidéo" className={field} />
          <input value={title} onChange={(event) => updateAttributes({ title: event.target.value.replace(/[[\]]/g, '') })} placeholder="Titre (facultatif)" aria-label="Titre de la vidéo" className={field} />
        </div>
      )}
      <div contentEditable={false} className={selected ? 'rounded-lg ring-2 ring-gold-400' : ''}>
        {playable
          ? <VideoPlayer url={url} title={title || 'Vidéo de la leçon'} />
          : editor.isEditable && <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-t3">{url ? 'Cette adresse ne peut pas être lue dans la page : un lien sera proposé à la place.' : 'Colle l’adresse d’une vidéo pour la voir ici.'}</p>}
      </div>
      {!playable && url && !editor.isEditable && (
        <p className="text-sm"><a href={url} target="_blank" rel="noopener noreferrer" className="text-gold-ink underline">{title || 'Ouvrir la vidéo'}<span className="sr-only"> (nouvel onglet)</span></a></p>
      )}
    </NodeViewWrapper>
  );
}
