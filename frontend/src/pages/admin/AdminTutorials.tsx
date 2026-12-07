import { useState } from 'react';
import { ImagePlus, Loader2, Pencil, Play, Plus, Trash2, X } from '@/components/icons';

import { AdminAction, AdminConfirm, AdminModal, AdminPagination, AdminRow, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import TagPicker from '@/components/admin/TagPicker';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import type { TutorialRequest } from '@/services/adminApi';
import { api } from '@/services/api';
import { fitCoverImage } from '@/lib/image';
import { youtubeThumbnail } from '@/lib/youtube';
import { ApiError } from '@/services/http';
import type { Category, Tag, Tutorial, TutorialStatus } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const field = 'input mt-2';

interface FormState {
  title: string;
  youtubeUrl: string;
  description: string;
  categoryId: string;
  tagIds: number[];
  durationMinutes: string;
  publishedAt: string;
  status: TutorialStatus;
  coverImage: string;
}

const EMPTY: FormState = { title: '', youtubeUrl: '', description: '', categoryId: '', tagIds: [], durationMinutes: '', publishedAt: '', status: 'DRAFT', coverImage: '' };

/** A datetime-local field reads local time: slicing the UTC string would shift the date at every save. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toForm(tutorial: Tutorial): FormState {
  return {
    title: tutorial.title,
    youtubeUrl: tutorial.youtubeUrl,
    description: tutorial.description,
    categoryId: String(tutorial.categoryId),
    tagIds: tutorial.tagIds,
    durationMinutes: tutorial.durationMinutes != null ? String(tutorial.durationMinutes) : '',
    publishedAt: tutorial.publishedAt ? toLocalInput(tutorial.publishedAt) : '',
    status: tutorial.status,
    coverImage: tutorial.coverImage ?? '',
  };
}

function toRequest(form: FormState): TutorialRequest {
  return {
    title: form.title.trim(),
    youtubeUrl: form.youtubeUrl.trim(),
    description: form.description.trim(),
    categoryId: Number(form.categoryId),
    tagIds: form.tagIds,
    durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : undefined,
    publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : undefined,
    status: form.status,
    coverImage: form.coverImage || undefined,
  };
}

const complete = (form: FormState) => Boolean(form.title.trim() && form.youtubeUrl.trim() && form.description.trim() && form.categoryId);

interface CoverFieldProps {
  value: string;
  youtubeUrl: string;
  disabled: boolean;
  onChange: (url: string) => void;
}

/** The tutorial's cover: an uploaded image, or the YouTube thumbnail when none is chosen. */
function CoverField({ value, youtubeUrl, disabled, onChange }: CoverFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fallback = youtubeThumbnail(youtubeUrl);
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
          {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs text-t4">Aucune image</span>}
          {!value && fallback && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[11px] text-t2">Miniature YouTube</span>}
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
          <p className="text-xs leading-relaxed text-t4">Format 16:9, idéalement 1600 × 900. Elle remplace la miniature YouTube sur le site et dans les partages.</p>
          {error && <p role="alert" className="text-xs text-error-ink">{error}</p>}
        </div>
      </div>
    </div>
  );
}

interface TutorialFieldsProps {
  form: FormState;
  categories: Category[];
  tags: Tag[];
  disabled: boolean;
  onChange: (patch: Partial<FormState>) => void;
  onTagCreated: () => void;
}

function TutorialFields({ form, categories, tags, disabled, onChange, onTagCreated }: TutorialFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm text-t2 sm:col-span-2">Titre du tutoriel
        <input required maxLength={200} disabled={disabled} value={form.title} onChange={(event) => onChange({ title: event.target.value })} placeholder="Ex. Ton premier conteneur Docker" className={field} />
      </label>
      <label className="block text-sm text-t2 sm:col-span-2">Lien YouTube
        <input required type="url" maxLength={1000} disabled={disabled} value={form.youtubeUrl} onChange={(event) => onChange({ youtubeUrl: event.target.value })} placeholder="https://www.youtube.com/watch?v=…" className={field} />
      </label>
      <label className="block text-sm text-t2 sm:col-span-2">Description
        <textarea required rows={6} disabled={disabled} value={form.description} onChange={(event) => onChange({ description: event.target.value })} placeholder="Ce qu’on apprend, et ce qu’il faut savoir avant de commencer." className={field} />
      </label>
      <label className="block text-sm text-t2">Catégorie
        <select required disabled={disabled} value={form.categoryId} onChange={(event) => onChange({ categoryId: event.target.value })} className={field}>
          <option value="">Choisir une catégorie</option>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <TagPicker tags={tags} selected={form.tagIds} onChange={(tagIds) => onChange({ tagIds })} onCreated={onTagCreated} />
      <CoverField value={form.coverImage} youtubeUrl={form.youtubeUrl} disabled={disabled} onChange={(coverImage) => onChange({ coverImage })} />
      <label className="block text-sm text-t2">Durée en minutes (optionnel)
        <input type="number" min={1} max={600} disabled={disabled} value={form.durationMinutes} onChange={(event) => onChange({ durationMinutes: event.target.value })} placeholder="Ex. 18" className={field} />
      </label>
      <label className="block text-sm text-t2">Publié le (optionnel)
        <input type="datetime-local" disabled={disabled} value={form.publishedAt} onChange={(event) => onChange({ publishedAt: event.target.value })} className={field} />
      </label>
      <label className="block text-sm text-t2">Statut
        <select disabled={disabled} value={form.status} onChange={(event) => onChange({ status: event.target.value as TutorialStatus })} className={field}>
          <option value="DRAFT">Brouillon</option>
          <option value="PUBLISHED">Publié</option>
        </select>
      </label>
    </div>
  );
}

export default function AdminTutorials() {
  const [page, setPage] = useState(0);
  const tutorials = useApi((signal) => adminApi.tutorials(page, signal), [page]);
  const categories = useApi((signal) => api.categories(signal), []);
  const tags = useApi((signal) => api.tags(signal), []);
  const list = tutorials.data?.content ?? [];
  const [createForm, setCreateForm] = useState<FormState>(EMPTY);
  const [editing, setEditing] = useState<Tutorial | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY);
  const [pending, setPending] = useState<Tutorial | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  async function act(action: string, work: () => Promise<unknown>, onSuccess: () => void) {
    if (busy) return;
    setBusy(action);
    setFailure(null);
    setNotice('');
    try { await work(); onSuccess(); tutorials.reload(); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); }
    finally { setBusy(null); }
  }

  const fields = { categories: categories.data ?? [], tags: tags.data ?? [], disabled: !!busy, onTagCreated: tags.reload };

  return (
    <AdminSection title="Tutoriels" description="Tes vidéos YouTube : le lien, ta couverture, ta description, une catégorie et des tags.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (complete(createForm)) void act('create', () => adminApi.createTutorial(toRequest(createForm)), () => { setCreateForm(EMPTY); setNotice('Le tutoriel a été créé.'); });
        }}
        className="mb-8 rounded-lg border border-line-soft bg-card p-6"
      >
        <TutorialFields {...fields} form={createForm} onChange={(patch) => setCreateForm((form) => ({ ...form, ...patch }))} />
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={!!busy || !complete(createForm)} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden />{busy === 'create' ? 'Ajout…' : 'Ajouter le tutoriel'}
          </button>
        </div>
      </form>

      {failure && !editing && !pending && <p role="alert" className="mb-5 rounded-lg border border-gold-400/40 p-4 text-sm text-t1">{failure}</p>}
      {notice && <p role="status" className="mb-5 text-sm text-gold-ink">{notice}</p>}

      <AdminState loading={tutorials.loading} error={tutorials.error} empty={!list.length} emptyMessage="Aucun tutoriel. Ajoute ta première vidéo." onRetry={tutorials.reload}>
        {list.map((tutorial) => {
          const cover = tutorial.coverImage || youtubeThumbnail(tutorial.youtubeUrl);
          return (
            <AdminRow key={tutorial.id}>
              <span className="hidden aspect-video w-24 shrink-0 overflow-hidden rounded bg-noir-800 sm:block">{cover ? <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-gold-ink"><Play className="h-5 w-5" aria-hidden /></span>}</span>
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-base font-semibold leading-snug tracking-normal text-t1 sm:text-lg">{tutorial.title}</h2>
                <p className="mt-1 text-xs text-t3">
                  {tutorial.categoryName ? `${tutorial.categoryName} · ` : ''}
                  {tutorial.publishedAt ? dateFormat.format(new Date(tutorial.publishedAt)) : 'Pas encore publié'}
                </p>
              </div>
              <StatusBadge status={tutorial.status} />
              <div className="flex gap-2" role="group" aria-label={`Actions pour ${tutorial.title}`}>
                <AdminAction icon={Pencil} label="Modifier" disabled={!!busy} onClick={() => { setFailure(null); setEditForm(toForm(tutorial)); setEditing(tutorial); }} />
                <AdminAction icon={Trash2} label="Supprimer" danger disabled={!!busy} onClick={() => { setFailure(null); setPending(tutorial); }} />
              </div>
            </AdminRow>
          );
        })}
        <AdminPagination page={page} totalPages={tutorials.data?.totalPages ?? 0} totalElements={tutorials.data?.totalElements ?? 0} busy={!!busy} onChange={setPage} />
      </AdminState>

      <AdminModal open={!!editing} onClose={() => { setEditing(null); setFailure(null); }} title="Modifier le tutoriel" description="Son adresse sur le site ne change pas, même si le titre change." busy={!!busy} wide>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (editing) void act(`edit-${editing.id}`, () => adminApi.updateTutorial(editing.id, toRequest(editForm)), () => { setEditing(null); setNotice('Le tutoriel a été modifié.'); });
          }}
          className="space-y-5"
        >
          <TutorialFields {...fields} form={editForm} onChange={(patch) => setEditForm((form) => ({ ...form, ...patch }))} />
          {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" disabled={!!busy} onClick={() => { setEditing(null); setFailure(null); }} className="btn-secondary">Annuler</button>
            <button disabled={!!busy || !complete(editForm)} className="btn-primary">{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </AdminModal>

      <AdminConfirm
        open={!!pending}
        title="Supprimer ce tutoriel ?"
        description={pending ? `« ${pending.title} » sera retiré du site définitivement.` : ''}
        busy={!!busy}
        error={failure}
        onCancel={() => { setPending(null); setFailure(null); }}
        onConfirm={() => { if (pending) void act(`delete-${pending.id}`, () => adminApi.deleteTutorial(pending.id), () => { setPending(null); setNotice('Le tutoriel a été supprimé.'); }); }}
      />
    </AdminSection>
  );
}
