import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminConfirm, AdminSection, AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import StateDot from '@/components/admin/kit/StateDot';
import EventPanel from '@/components/admin/surprise/EventPanel';
import ItemForm from '@/components/admin/surprise/ItemForm';
import UploadZone from '@/components/admin/surprise/UploadZone';
import { useUploads } from '@/components/admin/surprise/useUploads';
import { ArrowUp, ChevronDown, ChevronUp, Download, Eye, EyeOff, Pencil, Trash2 } from '@/components/icons';
import GiftCover from '@/components/surprise/GiftCover';
import { useApi } from '@/hooks/useApi';
import { useSurprise } from '@/hooks/useSurprise';
import { matches } from '@/lib/matches';
import { saveWithBrowser } from '@/lib/saveFile';
import { fileSize, KIND_LABELS } from '@/lib/surprise';
import { adminApi } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { PreparedSurpriseItem } from '@/services/types';

type Shown = 'all' | 'online' | 'hidden' | 'homeless';

const KEEPS: Record<Shown, (item: PreparedSurpriseItem) => boolean> = {
  all: () => true,
  online: (item) => item.published,
  hidden: (item) => !item.published,
  homeless: (item) => !item.domain,
};

/** The collection of the event, prepared ahead of time: nothing here shows before the hour. */
export default function AdminSurprise() {
  const list = useApi((signal) => adminApi.surpriseItems(signal), []);
  const broken = useApi((signal) => adminApi.surpriseBroken(signal), []);
  const categories = useApi((signal) => api.categories(signal), []);
  const { moment } = useSurprise();
  const [shown, setShown] = useState<Shown>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<PreparedSurpriseItem | null>(null);
  const [removing, setRemoving] = useState<PreparedSurpriseItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const refresh = () => { list.reload(); broken.reload(); };
  const { uploads, send, dismiss } = useUploads(refresh);

  const items = list.data ?? [];
  const rows = items.filter((item) => KEEPS[shown](item) && matches(search, item.title, item.author, item.domain));
  const ready = items.filter((item) => !item.published && item.domain);

  /** One change at a time, then the list as the server now has it. */
  async function act(call: () => Promise<unknown>, otherwise: string): Promise<boolean> {
    setBusy(true);
    setFailure(null);
    try {
      await call();
      return true;
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : otherwise);
      return false;
    } finally {
      setBusy(false);
      list.reload();
    }
  }

  const publish = (item: PreparedSurpriseItem) => act(() => adminApi.publishSurpriseItem(item.id, !item.published), 'Le changement n’a pas été enregistré.');

  const publishAll = () => act(async () => { for (const item of ready) await adminApi.publishSurpriseItem(item.id, true); }, 'Toutes les ressources n’ont pas pu être publiées.');

  const file = (item: PreparedSurpriseItem, categoryId: number | null) => act(() => adminApi.editSurpriseItem(item.id, {
    title: item.title, description: item.description, author: item.author, kind: item.kind, categoryId, pages: item.pages ?? null, language: item.language ?? null,
  }), 'Le domaine n’a pas été enregistré.');

  function place(item: PreparedSurpriseItem, to: number) {
    const ids = items.map((one) => one.id).filter((id) => id !== item.id);
    ids.splice(Math.max(0, to), 0, item.id);
    return act(() => adminApi.orderSurpriseItems(ids), 'L’ordre n’a pas été enregistré.');
  }

  async function remove() {
    if (removing && await act(() => adminApi.deleteSurpriseItem(removing.id), 'La suppression a échoué.')) { setRemoving(null); broken.reload(); }
  }

  const count = (key: Shown) => items.filter(KEEPS[key]).length;

  return (
    <AdminSection title="Surprise de Noël"
      action={<>
        {ready.length > 0 && <button type="button" disabled={busy} onClick={() => void publishAll()} className="btn-secondary">Publier ce qui est prêt ({ready.length})</button>}
        <Link to="/admin/surprise/apercu" className="btn-primary"><Eye className="h-4 w-4" aria-hidden />Voir l’aperçu</Link>
      </>}>
      <EventPanel moment={moment} items={items} broken={broken.data} />
      <div className="mb-6"><UploadZone uploads={uploads} onFiles={send} onDismiss={dismiss} /></div>
      {failure && !removing && <p role="alert" className="mb-4 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-t1">{failure}</p>}

      <AdminState loading={list.loading && !list.data} error={list.error} empty={items.length === 0} emptyMessage="Aucune ressource pour l’instant. Dépose tes premiers fichiers au-dessus." onRetry={list.reload}>
        <ListToolbar search={{ value: search, onChange: setSearch, label: 'Chercher une ressource' }} filter={shown} onFilter={setShown}
          filters={[
            { key: 'all', label: 'Toutes', count: count('all') },
            { key: 'online', label: 'Publiées', count: count('online') },
            { key: 'hidden', label: 'Masquées', count: count('hidden') },
            ...(count('homeless') || shown === 'homeless' ? [{ key: 'homeless' as const, label: 'Sans domaine', count: count('homeless') }] : []),
          ]} />
        {rows.length === 0 ? <p role="status" className="rounded-lg bg-card px-5 py-8 text-center text-sm text-t3">Rien ne correspond.</p> : (
          <RecordTable label="Ressources" nameHeader="Ressource" rows={rows} rowKey={(item) => item.id} name={(item) => item.title} open={(item) => () => setEditing(item)}
            detail={(item) => `${KIND_LABELS[item.kind]}, ${item.format}, ${fileSize(item.size)}${item.author ? ` · ${item.author}` : ''}`}
            state={(item) => broken.data?.includes(item.id) ? <StateDot tone="todo">Fichier introuvable</StateDot> : <StateDot tone={item.published ? 'online' : 'draft'}>{item.published ? 'Publiée' : 'Masquée'}</StateDot>}
            brief={(item) => item.domain ?? 'Sans domaine'}
            columns={[
              { header: 'Couverture', from: 'lg', cell: (item) => <span className="block aspect-[3/4] w-9 overflow-hidden rounded-sm"><GiftCover key={item.updatedAt} item={item} src={adminApi.surpriseCover(item.id, item.updatedAt)} /></span> },
              { header: 'Domaine', cell: (item) => (
                <select aria-label={`Domaine de ${item.title}`} value={item.categoryId ?? ''} disabled={busy} onChange={(event) => void file(item, event.target.value ? Number(event.target.value) : null)}
                  className="input relative z-10 h-10 w-44 px-2 text-sm">
                  <option value="">À choisir</option>
                  {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              ) },
              { header: 'Pris', from: 'lg', numeric: true, cell: (item) => item.downloads.toLocaleString('fr-FR') },
            ]}
            menu={(item) => {
              const at = items.indexOf(item);
              return [
                { label: item.published ? 'Masquer' : 'Publier', icon: item.published ? EyeOff : Eye, disabled: busy, onSelect: () => void publish(item) },
                { label: 'Modifier', icon: Pencil, onSelect: () => setEditing(item) },
                { label: 'Ouvrir le fichier', icon: Download, onSelect: () => saveWithBrowser(adminApi.surpriseFile(item.id)) },
                { label: 'Mettre en premier', icon: ArrowUp, disabled: busy || at === 0, onSelect: () => void place(item, 0) },
                { label: 'Monter', icon: ChevronUp, disabled: busy || at === 0, onSelect: () => void place(item, at - 1) },
                { label: 'Descendre', icon: ChevronDown, disabled: busy || at === items.length - 1, onSelect: () => void place(item, at + 1) },
                { label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => setRemoving(item) },
              ];
            }} />
        )}
      </AdminState>

      {editing && <ItemForm item={editing} categories={categories.data ?? []} onClose={() => setEditing(null)} onChanged={refresh} onSaved={() => { setEditing(null); refresh(); }} />}
      <AdminConfirm open={removing !== null} busy={busy} error={failure} onCancel={() => { setRemoving(null); setFailure(null); }} onConfirm={() => void remove()}
        title={`Supprimer « ${removing?.title ?? ''} » ?`} description="Le fichier et sa couverture sont effacés pour de bon." />
    </AdminSection>
  );
}
