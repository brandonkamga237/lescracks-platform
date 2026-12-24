import { useState } from 'react';

import { AdminConfirm, AdminModal, AdminSection, AdminState } from '@/components/admin/AdminTable';
import RowMenu from '@/components/admin/kit/RowMenu';
import { Pencil, Plus, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { ApiError } from '@/services/http';

interface Named { id: number; name: string }

interface NameListProps {
  title: string;
  description: string;
  /** « un thème », « un tag »: what one line is. */
  one: string;
  placeholder: string;
  maxLength: number;
  deletion: (name: string) => string;
  load: (signal: AbortSignal) => Promise<Named[]>;
  create: (name: string) => Promise<unknown>;
  rename: (id: number, name: string) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
}

/** A list that is nothing but names: typed to find one or to add it, renamed and deleted from its line. */
export default function NameList({ title, description, one, placeholder, maxLength, deletion, load, create, rename, remove }: NameListProps) {
  const names = useApi(load, []);
  const [word, setWord] = useState('');
  const [editing, setEditing] = useState<Named | null>(null);
  const [draft, setDraft] = useState('');
  const [removing, setRemoving] = useState<Named | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const all = names.data ?? [];
  const shown = all.filter((item) => matches(word, item.name));
  const typed = word.trim();
  const exists = all.some((item) => item.name.toLocaleLowerCase('fr') === typed.toLocaleLowerCase('fr'));

  async function act(work: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    try { await work(); setEditing(null); setRemoving(null); setWord(''); names.reload(); }
    catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); }
    finally { setBusy(false); }
  }

  return (
    <AdminSection title={title} description={description}>
      <form onSubmit={(event) => { event.preventDefault(); if (typed && !exists) void act(() => create(typed)); }} className="mb-3 flex gap-2">
        <input aria-label={`Chercher ou ajouter ${one}`} placeholder={placeholder} maxLength={maxLength} value={word} onChange={(event) => { setWord(event.target.value); setFailure(null); }} className="input min-w-0 flex-1" />
        <button type="submit" disabled={busy || !typed || exists} className="btn-secondary shrink-0"><Plus className="h-4 w-4" aria-hidden />Ajouter</button>
      </form>
      {failure && !editing && !removing && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}
      <AdminState loading={names.loading && !names.data} error={names.error} empty={shown.length === 0} emptyMessage={typed ? `« ${typed} » n’existe pas encore.` : 'La liste est vide.'} onRetry={names.reload}>
        <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {shown.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-1 pl-4 pr-2 text-sm">
              <span className="min-w-0 flex-1 text-t1 [overflow-wrap:anywhere]">{item.name}</span>
              <RowMenu label={item.name} items={[
                { label: 'Renommer', icon: Pencil, onSelect: () => { setFailure(null); setDraft(item.name); setEditing(item); } },
                { label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => { setFailure(null); setRemoving(item); } },
              ]} />
            </li>
          ))}
        </ul>
      </AdminState>

      <AdminModal open={editing !== null} onClose={() => { setEditing(null); setFailure(null); }} title="Renommer" description="Les contenus qui le portent prennent le nouveau nom." busy={busy}>
        <form onSubmit={(event) => { event.preventDefault(); if (editing && draft.trim()) void act(() => rename(editing.id, draft.trim())); }} className="space-y-5">
          <label className="block text-sm text-t2">Nom
            <input required autoFocus maxLength={maxLength} value={draft} onChange={(event) => setDraft(event.target.value)} className="input mt-2" />
          </label>
          {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
          <div className="flex justify-end"><button type="submit" disabled={busy || !draft.trim()} className="btn-primary">{busy ? 'Enregistrement…' : 'Enregistrer'}</button></div>
        </form>
      </AdminModal>
      <AdminConfirm open={removing !== null} title={`Supprimer « ${removing?.name ?? ''} » ?`} description={removing ? deletion(removing.name) : ''} busy={busy} error={failure}
        onCancel={() => { setRemoving(null); setFailure(null); }} onConfirm={() => { if (removing) void act(() => remove(removing.id)); }} />
    </AdminSection>
  );
}
