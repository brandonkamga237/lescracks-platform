import { useId, useState } from 'react';

import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { Tag } from '@/services/types';

interface TagPickerProps {
  tags: Tag[];
  selected: number[];
  onChange: (ids: number[]) => void;
  /** A tag was just created: the list of tags is out of date. */
  onCreated: () => void;
}

/** Chosen tags first, then those matching what is typed; a new word becomes a tag in one click. */
export default function TagPicker({ tags, selected, onChange, onCreated }: TagPickerProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const needle = query.trim().toLocaleLowerCase('fr');
  const chosen = tags.filter((tag) => selected.includes(tag.id));
  const matches = needle ? tags.filter((tag) => !selected.includes(tag.id) && tag.name.toLocaleLowerCase('fr').includes(needle)).slice(0, 12) : [];
  const exists = tags.some((tag) => tag.name.toLocaleLowerCase('fr') === needle);

  const toggle = (id: number) => onChange(selected.includes(id) ? selected.filter((tagId) => tagId !== id) : [...selected, id]);

  async function create(name: string) {
    setBusy(true);
    setError('');
    try {
      const created = await adminApi.createTag(name);
      onCreated();
      onChange([...selected, created.id]);
      setQuery('');
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Le tag n’a pas pu être créé.');
    } finally {
      setBusy(false);
    }
  }

  const chip = (tag: Tag, on: boolean) => (
    <button key={tag.id} type="button" aria-pressed={on} onClick={() => toggle(tag.id)}
      className={`min-h-9 rounded border px-3 text-xs transition-colors ${on ? 'border-gold-400 bg-gold-400/10 text-gold-ink' : 'border-line text-t3 hover:text-t1'}`}>
      {tag.name}
    </button>
  );

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium text-t1">Tags</label>
      {chosen.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{chosen.map((tag) => chip(tag, true))}</div>}
      <input id={inputId} value={query} maxLength={60} onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (needle && !exists && !busy) void create(query.trim()); } }}
        placeholder="Chercher ou créer un tag…" className="input mt-2" />
      {matches.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{matches.map((tag) => chip(tag, false))}</div>}
      {needle && !exists && (
        <button type="button" disabled={busy} onClick={() => void create(query.trim())} className="mt-2 text-xs font-medium text-gold-ink underline underline-offset-4 disabled:opacity-60">
          {busy ? 'Création…' : `Créer le tag « ${query.trim()} »`}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-error-ink">{error}</p>}
    </div>
  );
}
