import { useState } from 'react';

import { Award, HelpCircle, User, type IconType } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { useSnooze } from '@/hooks/useSnooze';
import { plural } from '@/lib/courseTime';
import { FIELD_LABEL } from '@/lib/memberProfile';
import { api } from '@/services/api';

export interface Reminder {
  to: string;
  Icon: IconType;
  title: string;
  text: string;
  hide: () => void;
}

/**
 * The one reminder worth showing now: questions due, then what the member earned, then what their
 * profile lacks. One at a time, and closing it does not bring the next one up.
 */
export function useReminder(): Reminder | null {
  const { user } = useSession();
  const review = useApi((signal) => api.review(signal), [], `my-review:${user?.id}`);
  const certificates = useApi((signal) => api.myCertificates(signal), [], `my-certificates:${user?.id}`);
  const badges = useApi((signal) => api.myBadges(signal), [], `my-badges:${user?.id}`);
  const due = review.data?.due ?? 0;
  const held = (certificates.data ?? []).filter((certificate) => !certificate.revoked).length;
  const earned = badges.data?.length ?? 0;

  const [closed, setClosed] = useState(false);
  const [reviewHidden, hideReview] = useSnooze('review', 1);
  const [proofsHidden, hideProofs] = useSnooze(`proofs-${held}-${earned}`);
  const [profileHidden, hideProfile] = useSnooze('profile');
  const closing = (hide: () => void) => () => { hide(); setClosed(true); };

  // Wait for all three: a reminder that turns into another under the finger is a trap.
  const settling = [review, certificates, badges].some((call) => call.loading && !call.data);
  if (closed || settling || !user) return null;
  if (due > 0 && !reviewHidden) {
    return { to: '/cours/revision', Icon: HelpCircle, title: `${plural(due, 'question')} à réviser`, text: 'Quelques minutes pour ne pas oublier.', hide: closing(hideReview) };
  }
  if (held + earned > 0 && !proofsHidden) {
    const title = [held > 0 && plural(held, 'certificat'), earned > 0 && plural(earned, 'badge')].filter(Boolean).join(' et ');
    return { to: '/profil#preuves', Icon: Award, title, text: 'Retrouve-les et partage leur lien.', hide: closing(hideProofs) };
  }
  if (user.completion < 100 && user.missing.length > 0 && !profileHidden) {
    const missing = user.missing.slice(0, 2).map((field) => FIELD_LABEL[field].toLocaleLowerCase('fr')).join(' et ');
    return { to: '/profil', Icon: User, title: `Profil complété à ${user.completion} %`, text: `Il manque ${missing}.`, hide: closing(hideProfile) };
  }
  return null;
}
