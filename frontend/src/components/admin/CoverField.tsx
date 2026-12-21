import { useState } from 'react';

import { ImagePlus, Loader2, X } from '@/components/icons';
import { fitCoverImage } from '@/lib/image';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';

interface CoverFieldProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  /** Shown while nothing is chosen, with a word saying what it is. */
  fallback?: string | null;
  fallbackLabel?: string;
  hint: string;
}

/** The picture that announces a piece of content: uploaded, replaced or removed. */
export default function CoverField({ value, onChange, disabled = false, fallback, fallbackLabel, hint }: CoverFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const shown = value || fallback;

  async function upload(file: File) {
    setUploading(true);
    setError('');
    try {
      const { url } = await adminApi.uploadImage(await fitCoverImage(file));
      onChange(url);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'L’envoi de l’image a échoué. Réessaie.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="sm:col-span-2">
      <p className="text-sm text-t2">Couverture</p>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded border border-line bg-noir-800 sm:w-56">
          {shown ? <img src={shown} alt="" className="h-full w-full object-contain" /> : <span className="flex h-full items-center justify-center text-xs text-t4">Aucune image</span>}
          {!value && fallback && fallbackLabel && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[11px] text-t2">{fallbackLabel}</span>}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className={`btn-secondary cursor-pointer ${disabled || uploading ? 'pointer-events-none opacity-50' : ''}`}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
              {uploading ? 'Envoi…' : value ? 'Changer l’image' : 'Choisir une image'}
              <input type="file" accept="image/*" className="sr-only" disabled={disabled || uploading} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ''; }} />
            </label>
            {value && <button type="button" disabled={disabled} onClick={() => onChange('')} className="btn-secondary text-t3"><X className="h-4 w-4" aria-hidden />Retirer</button>}
          </div>
          <p className="text-xs leading-relaxed text-t4">{hint}</p>
          {error && <p role="alert" className="text-xs text-error-ink">{error}</p>}
        </div>
      </div>
    </div>
  );
}
