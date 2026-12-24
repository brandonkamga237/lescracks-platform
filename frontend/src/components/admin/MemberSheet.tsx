import { useState } from 'react';

import { AdminModal } from '@/components/admin/AdminTable';
import MemberActivityPanel from '@/components/admin/MemberActivityPanel';
import { useApi } from '@/hooks/useApi';
import { GOAL_LABEL, PROVIDER_LABEL, SITUATION_LABEL } from '@/lib/memberProfile';
import { countryName, displayPhone } from '@/lib/phone';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminUser } from '@/services/types';

export const MEMBER_STATUS: Record<AdminUser['status'], string> = { ACTIVE: 'Actif', INACTIVE: 'Inactif', BANNED: 'Suspendu' };

export const memberName = (user: AdminUser) => [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email;

const day = (value: string) => new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const rows = (user: AdminUser): Array<[string, string]> => [
  ['Compte', MEMBER_STATUS[user.status]],
  ['Connexion', PROVIDER_LABEL[user.provider]],
  ['Inscrit', day(user.createdAt)],
  ['Dernière visite', user.lastSeenAt ? day(user.lastSeenAt) : 'Jamais'],
  ['Première page vue', user.signupPath ?? 'Inconnue'],
  ['Profil rempli', `${user.completion} %`],
  ['Téléphone', user.phone ? displayPhone(user.phone) : 'Non donné'],
  ['Pays et ville', [countryName(user.country), user.location].filter(Boolean).join(', ') || 'Non donnés'],
  ['Situation', user.situation ? SITUATION_LABEL[user.situation] : 'Non donnée'],
  ['Objectif', user.goal ? GOAL_LABEL[user.goal] : 'Non donné'],
  ['Messages WhatsApp ou SMS', user.marketingConsent ? 'Acceptés' : 'Refusés'],
];

interface MemberSheetProps {
  id: number;
  onClose: () => void;
  /** Called after a support action, so the list shows the new state. */
  onChanged: () => void;
}

/** One member: how to help them in, who they are, and what they did here. */
export default function MemberSheet({ id, onClose, onChanged }: MemberSheetProps) {
  const { data, error, reload } = useApi((signal) => adminApi.user(id, signal), [id]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function act(action: 'resend' | 'verify') {
    setBusy(true);
    setMessage(null);
    try {
      await (action === 'resend' ? adminApi.resendUserVerification(id) : adminApi.verifyUser(id));
      setMessage({ ok: true, text: action === 'resend' ? 'Nouveau lien envoyé.' : 'Adresse confirmée.' });
      reload();
      onChanged();
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof ApiError ? cause.message : 'L’action a échoué. Réessaie.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal open wide onClose={onClose} title={data ? memberName(data) : 'Membre'} description={data?.email ?? 'Chargement…'}>
      {error && <p role="alert" className="text-sm text-error-ink">{error.message}</p>}
      {data && !data.verified && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold-400/25 bg-gold-400/5 p-4">
          <p className="min-w-0 flex-1 basis-60 text-sm text-t1">Son adresse n’est pas encore confirmée. S’il t’a écrit depuis celle-ci, tu peux la confirmer pour lui.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => void act('resend')} className="btn-secondary">Renvoyer le lien</button>
            <button type="button" disabled={busy} onClick={() => void act('verify')} className="btn-secondary">Confirmer l’adresse</button>
          </div>
        </div>
      )}
      {message && <p role={message.ok ? 'status' : 'alert'} className={`mb-4 text-sm ${message.ok ? 'text-success-ink' : 'text-error-ink'}`}>{message.text}</p>}
      {data && (
        <dl className="grid gap-x-10 text-sm sm:grid-cols-2">
          {rows(data).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-line-soft py-2.5"><dt className="text-t3">{label}</dt><dd className="text-right text-t1 [overflow-wrap:anywhere]">{value}</dd></div>
          ))}
        </dl>
      )}
      {data && <MemberActivityPanel memberId={data.id} email={data.email} />}
    </AdminModal>
  );
}
