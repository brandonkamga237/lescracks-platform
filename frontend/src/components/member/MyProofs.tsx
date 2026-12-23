import { Link } from 'react-router-dom';
import { Award, ArrowRight } from '@/components/icons';

import DashSection from '@/components/member/DashSection';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';

/** What the member has earned, with the way to open it: nothing while they have earned nothing, the shelves above carry the invitation. */
export default function MyProofs() {
  const { user } = useSession();
  const certificates = useApi((signal) => api.myCertificates(signal), [], `my-certificates:${user?.id}`);
  const badges = useApi((signal) => api.myBadges(signal), [], `my-badges:${user?.id}`);
  const held = (certificates.data ?? []).filter((certificate) => !certificate.revoked);
  const earned = badges.data ?? [];
  if (held.length === 0 && earned.length === 0) return null;

  const parts = [
    held.length > 0 ? `${held.length} certificat${held.length > 1 ? 's' : ''} ou attestation${held.length > 1 ? 's' : ''}` : null,
    earned.length > 0 ? `${earned.length} badge${earned.length > 1 ? 's' : ''}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <DashSection id="proofs-title" title="Tes preuves" more={{ to: '/profil', label: 'Profil' }}>
      <Link to="/profil" className="group flex items-center gap-4 border-y border-line py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Award className="h-5 w-5" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium group-hover:text-gold-ink">{parts}</span>
          <span className="mt-0.5 block text-xs text-t3">Chacun se partage par son lien.</span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-t4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </DashSection>
  );
}
