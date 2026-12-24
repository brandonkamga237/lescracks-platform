import { Check, Download } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useArchive } from '@/hooks/useArchive';
import { fileSize } from '@/lib/surprise';
import { cn } from '@/lib/utils';
import type { SurpriseSource } from '@/lib/surpriseSource';

interface TakeAllProps {
  source: SurpriseSource;
  count: number;
  size: number;
  onTaken: () => void;
}

/** Everything at once, in one archive. */
export default function TakeAll({ source, count, size, onTaken }: TakeAllProps) {
  const { state, take, cancel } = useArchive(source, onTaken);
  const busy = state.step === 'asking' || state.step === 'saving';
  const note = state.step === 'failed' ? state.message
    : state.step === 'handed' ? 'C’est parti, ton navigateur affiche la progression.'
      : state.step === 'done' ? 'L’archive est enregistrée sur ton appareil.'
        : state.step === 'saving' ? 'Garde cette page ouverte jusqu’au bout.' : null;
  return (
    <div className="ml-auto flex min-w-0 flex-1 flex-col items-end sm:flex-none">
      {note && <p role={state.step === 'failed' ? 'alert' : 'status'} className={cn('mb-1.5 text-right text-xs sm:text-sm', state.step === 'failed' ? 'text-error-ink' : 'text-yule-frost')}>{note}</p>}
      {state.step === 'saving' ? (
        <div className="flex h-12 w-full min-w-0 items-center gap-4 sm:w-80">
          <div className="min-w-0 flex-1">
            <div role="progressbar" aria-label="Téléchargement de toute la collection" aria-valuenow={Math.round(state.share * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-yule-snow/15">
              <div className="h-full origin-left bg-gold-400 transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${state.share})` }} />
            </div>
            <p className="mt-1.5 truncate text-xs tabular-nums text-yule-frost">{fileSize(state.share * size)} sur {fileSize(size)}</p>
          </div>
          <button type="button" onClick={cancel} className="min-h-11 shrink-0 text-sm text-yule-snow underline underline-offset-4">Annuler</button>
        </div>
      ) : (
        <Button type="button" size="lg" disabled={busy} onClick={take} title={`${count} ressource${count > 1 ? 's' : ''} dans une archive ZIP`} className="w-full whitespace-nowrap px-3 max-[359px]:text-sm sm:w-auto sm:px-7 short:h-11">
          {state.step === 'done' ? <Check className="h-5 w-5" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />}
          {state.step === 'done' ? 'Tout est à toi' : <>Tout emporter<span className="hidden font-normal opacity-70 sm:inline">{fileSize(size)}</span></>}
        </Button>
      )}
    </div>
  );
}
