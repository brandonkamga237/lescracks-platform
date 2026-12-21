import { useState } from 'react';
import { useLocation } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { ExamRegistration } from '@/services/types';

interface ExamRegistrationBarProps {
  slug: string;
}

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

/** Where the visitor stands with this exam: sign in, sign up, wait for the team, sit it. Administrators do not sit exams. */
export default function ExamRegistrationBar({ slug }: ExamRegistrationBarProps) {
  const { isSignedIn, isAdmin, user, signIn } = useSession();
  const { pathname } = useLocation();
  const member = isSignedIn && !isAdmin;
  const mine = useApi((signal) => (member ? api.examRegistration(slug, signal) : Promise.resolve(undefined)), [slug, member], member ? `exam-registration:${slug}` : undefined);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [changed, setChanged] = useState<ExamRegistration | null>(null);
  if (isAdmin) return null;
  const registration = changed ?? mine.data ?? null;

  async function act(action: () => Promise<ExamRegistration>) {
    setBusy(true);
    setFailure('');
    try {
      setChanged(await action());
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  const signUp = (label: string) => <Button type="button" disabled={busy} onClick={() => void act(() => api.registerForExam(slug))}>{label}</Button>;
  let line: string;
  let action: React.ReactNode = null;
  if (!isSignedIn) {
    line = 'Connecte-toi pour t’inscrire à cet examen.';
    action = <Button type="button" onClick={() => signIn(pathname)}>Se connecter</Button>;
  } else if (mine.loading && !changed) {
    line = 'Chargement de ton inscription…';
  } else if (!registration || registration.status === 'WITHDRAWN') {
    const retired = registration?.status === 'WITHDRAWN';
    if (user && !user.verified) {
      line = 'Vérifie ton adresse e-mail pour t’inscrire. Le lien t’a été envoyé à l’inscription.';
    } else {
      line = retired ? 'Tu as retiré ton inscription.' : 'L’équipe valide chaque inscription, puis t’écrit quand ton accès est ouvert.';
      action = signUp(retired ? 'M’inscrire de nouveau' : 'M’inscrire');
    }
  } else if (registration.status === 'PENDING') {
    line = 'Ton inscription est envoyée. L’équipe l’examine et t’écrit dès que ton accès est ouvert.';
    action = <Button type="button" variant="quiet" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Retirer mon inscription</Button>;
  } else if (registration.status === 'OPEN') {
    line = 'Ton accès est ouvert. Relis les règles ci-dessous : l’épreuve démarre depuis cette page.';
    action = <Button type="button" variant="quiet" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Renoncer à l’examen</Button>;
  } else {
    line = 'Ta demande n’a pas été retenue pour cet examen.';
  }

  return (
    <section aria-label="Mon inscription" className="mt-4 flex flex-col gap-3 rounded-card border border-gold-400/40 bg-gold-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-t1">{line}</p>
        {failure && <p role="alert" className="mt-1 text-sm text-error-ink">{failure}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </section>
  );
}
