import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { AdminConfirm, AdminPagination, AdminSection, AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import StateDot from '@/components/admin/kit/StateDot';
import MemberSheet, { MEMBER_STATUS, memberName } from '@/components/admin/MemberSheet';
import { Ban, Check, Download, Eye, EyeOff, Mail, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { PROVIDER_LABEL } from '@/lib/memberProfile';
import { countryName } from '@/lib/phone';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminUser } from '@/services/types';

const short = (value?: string) => (value ? new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Jamais');

type Filter = 'all' | 'yes' | 'no';
const ADDRESS: Record<Filter, string | null> = { all: null, yes: 'oui', no: 'non' };

function MemberState({ user }: { user: AdminUser }) {
  if (user.status !== 'ACTIVE') return <StateDot tone="off">{MEMBER_STATUS[user.status]}</StateDot>;
  return user.verified ? <StateDot tone="online">Actif</StateDot> : <StateDot tone="todo">Adresse à confirmer</StateDot>;
}

export default function AdminUsers() {
  const [params, setParams] = useSearchParams();
  const filter: Filter = params.get('adresse') === 'non' ? 'no' : params.get('adresse') === 'oui' ? 'yes' : 'all';
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const words = useDebouncedValue(search.trim());
  const [opened, setOpened] = useState<number | null>(null);
  const [removing, setRemoving] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const users = useApi((signal) => adminApi.users(page, words, { verified: filter === 'all' ? undefined : filter === 'yes' }, signal), [page, words, filter]);
  const overview = useApi((signal) => adminApi.overview(signal), []);
  const list = users.data?.content ?? [];
  const totals = overview.data;

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setFailure(null);
    setNotice('');
    try { await work(); setNotice(done); setRemoving(null); users.reload(); }
    catch (cause) { setFailure(cause instanceof ApiError ? cause.message : 'L’action a échoué. Réessaie.'); }
    finally { setBusy(false); }
  }

  const setStatus = (user: AdminUser, status: AdminUser['status']) =>
    void run(() => adminApi.updateUserStatus(user.id, status), `${memberName(user)} : compte ${MEMBER_STATUS[status].toLocaleLowerCase('fr')}.`);

  return (
    <AdminSection title="Membres"
      description={totals ? `${totals.users.toLocaleString('fr-FR')} comptes, ${totals.usersNewLast30d.toLocaleString('fr-FR')} nouveaux et ${totals.usersActiveLast30d.toLocaleString('fr-FR')} actifs ces 30 derniers jours.` : undefined}
      action={<button type="button" className="btn-secondary" disabled={busy} onClick={() => void run(() => adminApi.exportUsers(), 'La liste est téléchargée.')}><Download className="h-4 w-4" aria-hidden />Exporter</button>}>
      <ListToolbar search={{ value: search, onChange: (value) => { setSearch(value); setPage(0); }, label: 'Nom ou e-mail' }} filter={filter}
        onFilter={(key) => { const address = ADDRESS[key]; setPage(0); setParams(address ? { adresse: address } : {}, { replace: true }); }}
        filters={[
          { key: 'all', label: 'Tous', count: totals?.users },
          { key: 'yes', label: 'Adresse confirmée', count: totals?.verifiedUsers },
          { key: 'no', label: 'À confirmer', count: totals ? totals.users - totals.verifiedUsers : undefined },
        ]} />
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      {failure && !removing && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      <AdminState loading={users.loading && !users.data} error={users.error} empty={list.length === 0} emptyMessage="Personne ne correspond." onRetry={users.reload}>
        <RecordTable label="Membres" nameHeader="Membre" rows={list} rowKey={(user) => user.id} name={memberName} open={(user) => () => setOpened(user.id)}
          detail={(user) => (memberName(user) === user.email ? null : user.email)} state={(user) => <MemberState user={user} />}
          columns={[
            { header: 'Pays', from: 'xl', cell: (user) => countryName(user.country) || '—' },
            { header: 'Connexion', from: 'xl', cell: (user) => PROVIDER_LABEL[user.provider] },
            { header: 'Dernière visite', from: 'lg', cell: (user) => short(user.lastSeenAt) },
            { header: 'Inscrit', from: 'lg', cell: (user) => short(user.createdAt) },
          ]}
          menu={(user) => [
            { label: 'Ouvrir la fiche', icon: Eye, onSelect: () => setOpened(user.id) },
            ...(user.verified ? [] : [{ label: 'Renvoyer le lien', icon: Mail, disabled: busy, onSelect: () => void run(() => adminApi.resendUserVerification(user.id), `Nouveau lien envoyé à ${user.email}.`) }]),
            ...(user.status !== 'ACTIVE' ? [{ label: 'Réactiver le compte', icon: Check, disabled: busy, onSelect: () => setStatus(user, 'ACTIVE') }] : []),
            ...(user.status !== 'INACTIVE' ? [{ label: 'Rendre inactif', icon: EyeOff, disabled: busy, onSelect: () => setStatus(user, 'INACTIVE') }] : []),
            ...(user.status !== 'BANNED' ? [{ label: 'Suspendre', icon: Ban, disabled: busy, onSelect: () => setStatus(user, 'BANNED') }] : []),
            { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => { setFailure(null); setRemoving(user); } },
          ]} />
      </AdminState>
      {users.data && users.data.totalPages > 1 && <AdminPagination page={page} totalPages={users.data.totalPages} totalElements={users.data.totalElements} busy={users.loading} onChange={setPage} />}

      {opened !== null && <MemberSheet id={opened} onClose={() => setOpened(null)} onChanged={users.reload} />}
      <AdminConfirm open={removing !== null} title="Supprimer ce membre ?" busy={busy} error={failure} description={removing ? `Le compte de ${memberName(removing)} (${removing.email}) sera supprimé. C’est définitif.` : ''}
        onCancel={() => { setRemoving(null); setFailure(null); }} onConfirm={() => { if (removing) void run(() => adminApi.deleteUser(removing.id), `Le compte de ${memberName(removing)} est supprimé.`); }} />
    </AdminSection>
  );
}
