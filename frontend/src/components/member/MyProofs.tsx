import { Award } from '@/components/icons';

import PanelLink from '@/components/member/PanelLink';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';

/** What the member has earned, with the way to open it: nothing while they have earned nothing. */
export default function MyProofs() {
  const { user } = useSession();
  const certificates = useApi((signal) => api.myCertificates(signal), [], `my-certificates:${user?.id}`);
  const badges = useApi((signal) => api.myBadges(signal), [], `my-badges:${user?.id}`);
  const held = (certificates.data ?? []).filter((certificate) => !certificate.revoked).length;
  const earned = badges.data?.length ?? 0;
  if (held === 0 && earned === 0) return null;

  const title = [
    held > 0 ? `${held} certificat${held > 1 ? 's' : ''}` : null,
    earned > 0 ? `${earned} badge${earned > 1 ? 's' : ''}` : null,
  ].filter(Boolean).join(' et ');
  return <PanelLink to="/profil#preuves" Icon={Award} title={title} snooze={{ name: `proofs-${held}-${earned}` }}>Retrouve-les et partage leur lien.</PanelLink>;
}
