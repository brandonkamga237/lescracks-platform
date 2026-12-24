import { useState } from 'react';

import { AdminModal } from '@/components/admin/AdminTable';
import { ApiError } from '@/services/http';

interface CreateDialogProps {
  open: boolean;
  title: string;
  /** What happens next, in one sentence. */
  description: string;
  placeholder: string;
  maxLength: number;
  onClose: () => void;
  onCreate: (title: string) => Promise<void>;
}

/** A course or an exam starts with its title, nothing else; the rest is written in its own space. */
export default function CreateDialog({ open, title, description, placeholder, maxLength, onClose, onCreate }: CreateDialogProps) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    setFailure('');
    try {
      await onCreate(value.trim());
      setValue('');
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La création a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal open={open} onClose={() => { setValue(''); setFailure(''); onClose(); }} title={title} description={description} busy={busy}>
      <form onSubmit={(event) => void create(event)} className="space-y-5">
        <label className="block text-sm text-t2">Titre
          <input autoFocus maxLength={maxLength} value={value} placeholder={placeholder} className="input mt-2" onChange={(event) => setValue(event.target.value)} />
        </label>
        {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={busy || !value.trim()}>{busy ? 'Création…' : 'Créer'}</button>
        </div>
      </form>
    </AdminModal>
  );
}
