import { useState } from 'react';

import { AdminConfirm, AdminModal, AdminSection, AdminState } from '@/components/admin/AdminTable';
import RowMenu from '@/components/admin/kit/RowMenu';
import { Eye, EyeOff, Plus, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import type { AdminSummary } from '@/services/types';

export default function AdminAdmins() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletePending, setDeletePending] = useState<AdminSummary | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const admins = useApi((signal) => adminApi.admins(signal), []);
  const list = admins.data ?? [];

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (password.length < 10) {
      setError('Le mot de passe doit faire au moins 10 caractères.');
      return;
    }
    setBusy(true);
    try {
      await adminApi.createAdmin(username.trim(), password);
      setNotice(`${username} peut maintenant se connecter.`);
      setCreating(false);
      setUsername('');
      setPassword('');
      await admins.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'La création a échoué.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deletePending) return;
    setDeleteError('');
    setBusy(true);
    try {
      await adminApi.deleteAdmin(deletePending.id);
      setNotice('Le compte est supprimé.');
      setDeletePending(null);
      await admins.reload();
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : 'La suppression a échoué.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminSection title="Administrateurs"
      action={<button type="button" onClick={() => { setError(''); setCreating(true); }} className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Nouvel administrateur</button>}>
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      <AdminState
        loading={admins.loading}
        error={admins.error}
        empty={!list.length}
        emptyMessage="Aucun administrateur."
        onRetry={admins.reload}
      >
        <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {list.map((admin) => (
            <li key={admin.id} className="flex items-center gap-3 py-1.5 pl-4 pr-2 text-sm">
              <span className="min-w-0 flex-1 font-medium text-t1 [overflow-wrap:anywhere]">{admin.username}</span>
              <RowMenu label={admin.username} items={[{ label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => { setDeleteError(''); setDeletePending(admin); } }]} />
            </li>
          ))}
        </ul>
      </AdminState>

      <AdminModal open={creating} onClose={() => { setCreating(false); setUsername(''); setPassword(''); setError(''); }} busy={busy} title="Nouvel administrateur" description="Il se connecte sur la page de connexion du site, avec cette adresse et ce mot de passe.">
        <form onSubmit={create} className="space-y-5">
          <label className="block text-sm text-t2">Adresse email
            <input type="email" value={username} autoComplete="off" onChange={(event) => setUsername(event.target.value)} required maxLength={80} className="input mt-2" />
          </label>
          <div>
            <label htmlFor="admin-password" className="text-sm text-t2">Mot de passe, 10 caractères au moins</label>
            <div className="relative mt-2">
              <input id="admin-password" type={show ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} className="input pr-12" />
              <button type="button" onClick={() => setShow((value) => !value)} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded text-t4 transition-colors hover:text-t1" aria-label={show ? 'Masquer' : 'Afficher'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
          <div className="flex justify-end"><button type="submit" disabled={busy} className="btn-primary">{busy ? 'Création…' : 'Créer'}</button></div>
        </form>
      </AdminModal>

      <AdminConfirm
        open={!!deletePending}
        title="Supprimer cet administrateur ?"
        description={deletePending ? `Le compte de ${deletePending.username} sera supprimé définitivement.` : ''}
        busy={busy}
        error={deleteError}
        onCancel={() => { setDeletePending(null); setDeleteError(''); }}
        onConfirm={confirmDelete}
      />
    </AdminSection>
  );
}
