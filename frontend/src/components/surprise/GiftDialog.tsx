import { Download } from '@/components/icons';
import GiftCover from '@/components/surprise/GiftCover';
import PagedText from '@/components/surprise/PagedText';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { fileSize, KIND_LABELS, LANGUAGE_LABELS } from '@/lib/surprise';
import type { SurpriseItem } from '@/services/types';

interface GiftDialogProps {
  item: SurpriseItem | null;
  cover: (id: number) => string;
  failure: string | null;
  onTake: (item: SurpriseItem) => void;
  onClose: () => void;
}

/** One gift seen up close: what it is, who made it, and the way to keep it. */
export default function GiftDialog({ item, cover, failure, onTake, onClose }: GiftDialogProps) {
  const facts = item ? [
    item.domain,
    KIND_LABELS[item.kind],
    item.pages && `${item.pages.toLocaleString('fr-FR')} page${item.pages > 1 ? 's' : ''}`,
    item.language && LANGUAGE_LABELS[item.language],
    `${item.format}, ${fileSize(item.size)}`,
  ].filter(Boolean) : [];
  return (
    <Dialog open={item !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {item && (
        <DialogContent className="max-h-[92dvh] max-w-3xl grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-4 overflow-y-auto rounded-card border-0 bg-yule-dusk p-5 font-geist text-yule-snow sm:grid-cols-[15rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-9 sm:p-8 short:gap-y-1 short:p-4 short:sm:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="aspect-[3/4] w-full self-start overflow-hidden rounded-card shadow-float sm:row-span-2"><GiftCover item={item} src={cover(item.id)} /></div>
          <div className="min-w-0">
            <DialogTitle className="line-clamp-4 pr-7 text-lg font-bold leading-tight [overflow-wrap:anywhere] sm:line-clamp-3 sm:text-[1.75rem] short:sm:line-clamp-2 short:sm:text-xl">{item.title}</DialogTitle>
            {item.author && <p className="mt-1.5 truncate text-sm text-yule-frost sm:text-base">{item.author}</p>}
          </div>
          <div className="col-span-2 flex min-w-0 flex-col sm:col-span-1">
            <DialogDescription asChild><div><PagedText key={item.id} text={item.description || 'Ouvre-le, tu verras bien.'} /></div></DialogDescription>
            <p className="mt-4 text-sm text-yule-frost short:mt-2">{facts.join(' · ')}</p>
            <div className="mt-auto pt-5 short:pt-3">
              <Button type="button" size="lg" className="w-full sm:w-auto short:h-10" onClick={() => onTake(item)}><Download className="h-5 w-5" aria-hidden />Télécharger</Button>
              {failure && <p role="alert" className="mt-3 text-sm text-error-ink">{failure}</p>}
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
