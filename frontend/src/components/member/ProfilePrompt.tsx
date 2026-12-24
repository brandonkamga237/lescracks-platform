import { User } from '@/components/icons';

import PanelLink from '@/components/member/PanelLink';
import { FIELD_LABEL } from '@/lib/memberProfile';
import type { UserProfile } from '@/services/types';

/** What the member could still tell us, one thing at a time: their themes first, they change what the dashboard shows. */
export default function ProfilePrompt({ user }: { user: UserProfile }) {
  if (user.interestIds.length === 0) {
    return <PanelLink to="/profil#a-propos" Icon={User} title="Choisis tes thèmes" snooze={{ name: 'themes' }}>Les articles proposés ici suivront tes centres d’intérêt.</PanelLink>;
  }
  if (user.completion >= 100 || user.missing.length === 0) return null;
  return (
    <PanelLink to="/profil" Icon={User} title={`Profil complété à ${user.completion} %`} snooze={{ name: 'profile' }}>
      Il manque {user.missing.slice(0, 2).map((field) => FIELD_LABEL[field].toLocaleLowerCase('fr')).join(' et ')}.
    </PanelLink>
  );
}
