import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';

interface AttemptCertificateProps {
  attemptId: number;
}

/** The certificate a passed attempt earned, with its public page and the way to revoke it. */
export default function AttemptCertificate({ attemptId }: AttemptCertificateProps) {
  const loaded = useApi((signal) => adminApi.attemptCertificate(attemptId, signal), [attemptId]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const certificate = loaded.data;

  if (loaded.error) return <p role="alert" className="text-sm text-error-ink">Le certificat n’a pas pu être lu : {loaded.error.message}</p>;
  if (!certificate) return null;
  const { id, code, status } = certificate;

  async function revoke() {
    setBusy(true);
    setFailure(null);
    try {
      await adminApi.revokeCertificate(id);
      setConfirming(false);
      loaded.reload();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line-soft p-4 text-sm">
      <p className="min-w-0 text-t2">
        Certificat <Link to={`/attestations/${code}`} target="_blank" className="font-mono text-t1 underline">{code}</Link>
        {status === 'REVOKED' && <span className="text-error-ink"> · révoqué</span>}
      </p>
      {status === 'ISSUED' && <button type="button" className="btn-secondary" onClick={() => setConfirming(true)}>Révoquer le certificat</button>}
      <AdminConfirm open={confirming} title="Révoquer ce certificat ?" label="Révoquer" cancelLabel="Le garder valable" busy={busy} error={failure}
        description="Sa page publique dira qu’il a été révoqué et ne montrera plus ses preuves. Cette décision ne s’annule pas."
        onCancel={() => { setConfirming(false); setFailure(null); }} onConfirm={() => void revoke()} />
    </div>
  );
}
