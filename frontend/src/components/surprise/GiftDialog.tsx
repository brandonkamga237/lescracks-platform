import { Download } from '@/components/icons';
import GiftCover from '@/components/surprise/GiftCover';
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
    ['Domaine', item.domain],
    ['Type', KIND_LABELS[item.kind]],
    ['Pages', item.pages?.toLocaleString('fr-FR')],
    ['Langue', item.language && LANGUAGE_LABELS[item.language]],
    ['Fichier', `${item.format}, ${fileSize(item.size)}`],
  ].filter((fact): fact is [string, string] => Boolean(fact[1])) : [];
  return (
    <Dialog open={item !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      {item && (
        <DialogContent className="max-h-[92dvh] max-w-3xl gap-6 overflow-y-auto rounded-card border-0 bg-yule-dusk p-5 font-geist text-yule-snow sm:grid-cols-[15rem_minmax(0,1fr)] sm:gap-9 sm:p-8">
          <div className="mx-auto aspect-[3/4] w-40 overflow-hidden rounded-card shadow-float sm:w-full"><GiftCover item={item} src={cover(item.id)} /></div>
          <div className="flex min-w-0 flex-col">
            <DialogTitle className="text-2xl font-bold leading-tight sm:pr-8 sm:text-[1.75rem]">{item.title}</DialogTitle>
            {item.author && <p className="mt-2 text-yule-frost">{item.author}</p>}
            <DialogDescription className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-yule-snow/90">{item.description || 'Ouvre-le, tu verras bien.'}</DialogDescription>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              {facts.map(([label, value]) => <div key={label}><dt className="text-yule-frost">{label}</dt><dd className="mt-0.5 font-medium">{value}</dd></div>)}
            </dl>
            <div className="mt-auto pt-7">
              <Button type="button" size="lg" className="w-full sm:w-auto" onClick={() => onTake(item)}><Download className="h-5 w-5" aria-hidden />Télécharger</Button>
              {failure && <p role="alert" className="mt-3 text-sm text-error-ink">{failure}</p>}
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
