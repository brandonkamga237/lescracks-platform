import { Check, Download } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useArchive } from '@/hooks/useArchive';
import { fileSize } from '@/lib/surprise';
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
  return (
    <div className="min-w-0 max-w-md">
      {state.step === 'saving' ? (
        <div>
          <div role="progressbar" aria-label="Téléchargement de toute la collection" aria-valuenow={Math.round(state.share * 100)} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-yule-snow/15">
            <div className="h-full origin-left bg-gold-400 transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${state.share})` }} />
          </div>
          <p className="mt-2.5 flex items-center justify-between gap-4 text-sm text-yule-frost">
            <span className="tabular-nums">{fileSize(state.share * size)} sur {fileSize(size)}</span>
            <button type="button" onClick={cancel} className="min-h-11 text-yule-snow underline underline-offset-4 [@media(pointer:fine)]:min-h-0">Annuler</button>
          </p>
        </div>
      ) : (
        <Button type="button" size="lg" disabled={busy} onClick={take} className="w-full sm:w-auto">
          {state.step === 'done' ? <Check className="h-5 w-5" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />}
          {state.step === 'done' ? 'Tout est à toi' : 'Tout emporter'}
        </Button>
      )}
      <p role={state.step === 'failed' ? 'alert' : 'status'} className={state.step === 'failed' ? 'mt-3 text-sm text-error-ink' : 'mt-3 text-sm text-yule-frost'}>
        {state.step === 'failed' ? state.message
          : state.step === 'handed' ? 'C’est parti, ton navigateur affiche la progression.'
            : state.step === 'done' ? 'L’archive est enregistrée sur ton appareil.'
              : state.step === 'saving' ? 'Garde cette page ouverte jusqu’au bout.'
                : `${count} ressource${count > 1 ? 's' : ''} dans une archive ZIP de ${fileSize(size)}`}
      </p>
    </div>
  );
}
