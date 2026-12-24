import { useState, type FormEvent } from 'react';

import { AdminModal } from '@/components/admin/AdminTable';
import { ACCEPTED } from '@/components/admin/surprise/UploadZone';
import GiftCover from '@/components/surprise/GiftCover';
import { fileSize, KIND_LABELS, LANGUAGE_LABELS } from '@/lib/surprise';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Category, PreparedSurpriseItem, SurpriseItemDetails, SurpriseKind } from '@/services/types';

interface ItemFormProps {
  item: PreparedSurpriseItem;
  categories: Category[];
  onSaved: () => void;
  /** The file or the cover is saved at once, on its own. */
  onChanged: () => void;
  onClose: () => void;
}

const message = (cause: unknown, otherwise: string) => (cause instanceof ApiError ? cause.message : otherwise);

/** Everything one resource says about itself, next to the cover visitors will see. */
export default function ItemForm({ item: initial, categories, onSaved, onChanged, onClose }: ItemFormProps) {
  const [item, setItem] = useState(initial);
  const [draft, setDraft] = useState<SurpriseItemDetails>({
    title: initial.title, description: initial.description, author: initial.author, kind: initial.kind,
    categoryId: initial.categoryId ?? null, pages: initial.pages ?? null, language: initial.language ?? null,
  });
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [failure, setFailure] = useState('');
  const set = (patch: Partial<SurpriseItemDetails>) => setDraft((before) => ({ ...before, ...patch }));

  /** Cover and file go to the server as soon as they are chosen. */
  async function change(label: string, call: () => Promise<PreparedSurpriseItem>) {
    setSending(label);
    setFailure('');
    try {
      setItem(await call());
      onChanged();
    } catch (cause) {
      setFailure(message(cause, 'L’envoi a échoué.'));
    } finally {
      setSending(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFailure('');
    try {
      await adminApi.editSurpriseItem(item.id, draft);
      onSaved();
    } catch (cause) {
      setFailure(message(cause, 'L’enregistrement a échoué.'));
      setBusy(false);
    }
  }

  const shown = { ...item, ...draft, domain: categories.find((category) => category.id === draft.categoryId)?.name };
  const pick = 'btn-secondary w-full cursor-pointer px-3 text-xs focus-within:outline focus-within:outline-2 focus-within:outline-gold-400';

  return (
    <AdminModal open wide onClose={onClose} title="Modifier la ressource" description={`Fichier ${item.format}, ${fileSize(item.size)}. ${item.published ? 'Publiée.' : 'Masquée.'}`} busy={busy || sending !== null}>
      <form onSubmit={submit}>
        <fieldset disabled={busy || sending !== null} className="grid gap-7 sm:grid-cols-[11rem_minmax(0,1fr)]">
          <div>
            <div className="mx-auto aspect-[3/4] w-36 overflow-hidden rounded-card sm:w-full"><GiftCover key={item.updatedAt} item={shown} src={adminApi.surpriseCover(item.id, item.updatedAt)} /></div>
            <div className="mt-3 space-y-2">
              <label className={pick}>{item.cover ? 'Changer la couverture' : 'Ajouter une couverture'}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void change('Envoi de la couverture…', () => adminApi.changeSurpriseCover(item.id, file)); event.target.value = ''; }} />
              </label>
              {item.cover && <button type="button" onClick={() => void change('Retrait de la couverture…', () => adminApi.removeSurpriseCover(item.id))} className="btn-secondary w-full px-3 text-xs">Retirer la couverture</button>}
              <label className={pick}>Remplacer le fichier
                <input type="file" accept={ACCEPTED} className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void change('Envoi du fichier…', () => adminApi.replaceSurpriseFile(item.id, file, (share) => setSending(share < 1 ? `Envoi du fichier, ${Math.round(share * 100)} %` : 'Vérification du fichier…'))); event.target.value = ''; }} />
              </label>
              {sending && <p role="status" className="text-center text-xs text-gold-ink">{sending}</p>}
            </div>
          </div>
          <div className="space-y-5">
            <label className="block text-sm text-t2">Titre
              <input required maxLength={200} value={draft.title} onChange={(event) => set({ title: event.target.value })} className="input mt-2" />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm text-t2">Domaine
                <select value={draft.categoryId ?? ''} onChange={(event) => set({ categoryId: event.target.value ? Number(event.target.value) : null })} className="input mt-2">
                  <option value="">À choisir</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label className="block text-sm text-t2">Type
                <select value={draft.kind} onChange={(event) => set({ kind: event.target.value as SurpriseKind })} className="input mt-2">
                  {Object.entries(KIND_LABELS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm text-t2">Description
              <textarea rows={4} maxLength={2000} value={draft.description} onChange={(event) => set({ description: event.target.value })} placeholder="Ce qu’on y apprend, et à qui il servira." className="input mt-2" />
            </label>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_6rem_8rem]">
              <label className="block text-sm text-t2">Auteur
                <input maxLength={200} value={draft.author} onChange={(event) => set({ author: event.target.value })} className="input mt-2" />
              </label>
              <label className="block text-sm text-t2">Pages
                <input type="number" min={1} max={100000} value={draft.pages ?? ''} onChange={(event) => set({ pages: event.target.value ? Number(event.target.value) : null })} className="input mt-2" />
              </label>
              <label className="block text-sm text-t2">Langue
                <select value={draft.language ?? ''} onChange={(event) => set({ language: (event.target.value || null) as SurpriseItemDetails['language'] })} className="input mt-2">
                  <option value="">Non dite</option>
                  {Object.entries(LANGUAGE_LABELS).map(([language, label]) => <option key={language} value={language}>{label}</option>)}
                </select>
              </label>
            </div>
            {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
              <button type="submit" className="btn-primary">{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </div>
        </fieldset>
      </form>
    </AdminModal>
  );
}
