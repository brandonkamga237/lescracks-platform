import { useRef, useState } from 'react';

import type { Upload } from '@/components/admin/surprise/useUploads';
import { Plus, X } from '@/components/icons';
import { cn } from '@/lib/utils';

export const ACCEPTED = '.pdf,.epub,.docx,.pptx,.xlsx,.zip';

interface UploadZoneProps {
  uploads: Upload[];
  onFiles: (files: File[]) => void;
  onDismiss: (key: number) => void;
}

/** Files are dropped here, as many as wanted; each becomes a hidden resource titled after its name. */
export default function UploadZone({ uploads, onFiles, onDismiss }: UploadZoneProps) {
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div>
      <div onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); onFiles([...event.dataTransfer.files]); }}
        className={cn('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-dashed px-5 py-4 transition-colors', over ? 'border-gold-400 bg-gold-400/10' : 'border-line-strong')}>
        <div className="min-w-0">
          <p className="text-sm font-medium text-t1">Dépose tes fichiers ici, plusieurs à la fois si tu veux</p>
          <p className="mt-1 text-xs text-t3">PDF, EPUB, Word, PowerPoint, Excel ou ZIP, 95 Mo au plus. Rien n’est publié tant que tu ne le demandes pas.</p>
        </div>
        <button type="button" onClick={() => picker.current?.click()} className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Ajouter des fichiers</button>
        <input ref={picker} type="file" multiple accept={ACCEPTED} className="sr-only" tabIndex={-1} aria-label="Fichiers à ajouter" onChange={(event) => { onFiles([...(event.target.files ?? [])]); event.target.value = ''; }} />
      </div>
      {uploads.length > 0 && (
        <ul aria-label="Envois en cours" className="mt-3 space-y-2">
          {uploads.map((upload) => (
            <li key={upload.key} className="flex items-center gap-4 rounded-lg bg-card px-4 py-2.5 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate text-t1">{upload.name}</p>
                {upload.failure
                  ? <p role="alert" className="mt-0.5 text-xs text-error-ink">{upload.failure}</p>
                  : <div className="mt-2 h-1 overflow-hidden rounded-full bg-noir-700"><div className="h-full origin-left bg-gold-400 transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${upload.share})` }} /></div>}
              </div>
              {upload.failure
                ? <button type="button" onClick={() => onDismiss(upload.key)} aria-label={`Retirer ${upload.name} de la liste`} className="grid h-9 w-9 shrink-0 place-items-center rounded text-t3 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
                : <span className="w-24 shrink-0 text-right text-xs tabular-nums text-t3">{upload.share === 0 ? 'En attente' : upload.share < 1 ? `${Math.round(upload.share * 100)} %` : 'Vérification…'}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
