import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { durationLabel } from '@/lib/examSession';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { ExamRegistration } from '@/services/types';

interface ExamRegistrationBarProps {
  slug: string;
  durationMinutes: number;
}

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

/** Where the visitor stands with this exam: sign in, sign up, wait for the team, sit it. Administrators do not sit exams. */
export default function ExamRegistrationBar({ slug, durationMinutes }: ExamRegistrationBarProps) {
  const { isSignedIn, isAdmin, user, signIn } = useSession();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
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

  async function start() {
    setBusy(true);
    setFailure('');
    try {
      await api.startExamSitting(slug);
      navigate(`/examens/${encodeURIComponent(slug)}/epreuve`);
    } catch (error) {
      setConfirming(false);
      setFailure(messageOf(error));
      setBusy(false);
    }
  }

  const signUp = (label: string) => <Button type="button" disabled={busy} onClick={() => void act(() => api.registerForExam(slug))}>{label}</Button>;
  let line: string;
  let note: string | null = null;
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
      note = 'Si tu réussis, ton certificat a une page publique : toute personne qui en reçoit le lien y lit ton nom, l’examen et les compétences validées.';
      action = signUp(retired ? 'M’inscrire de nouveau' : 'M’inscrire');
    }
  } else if (registration.status === 'PENDING') {
    line = 'Ton inscription est envoyée. L’équipe l’examine et t’écrit dès que ton accès est ouvert.';
    action = <Button type="button" variant="quiet" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Retirer mon inscription</Button>;
  } else if (registration.status === 'OPEN') {
    // eslint-disable-next-line react-hooks/purity
    const waiting = registration.opensAt !== null && Date.now() < Date.parse(registration.opensAt);
    line = waiting
      ? `Ta prochaine tentative s’ouvre le ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(registration.opensAt as string))}, avec un autre sujet.`
      : registration.opensAt ? 'Ta prochaine tentative est ouverte, avec un autre sujet. Démarre quand tu es prêt : le décompte ne s’arrête plus.'
        : 'Ton accès est ouvert. Relis les règles ci-dessous, puis démarre quand tu es prêt : le décompte ne s’arrête plus.';
    action = waiting ? <Button asChild variant="secondary"><Link to={`/examens/${encodeURIComponent(slug)}/epreuve`}>Voir mon résultat</Link></Button> : (
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="quiet" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Renoncer</Button>
        <Button type="button" disabled={busy} onClick={() => setConfirming(true)}>Commencer l’épreuve</Button>
      </div>
    );
  } else if (registration.status === 'SITTING') {
    line = 'Tu as commencé cette épreuve. Tu peux la rouvrir tant qu’il reste du temps, depuis n’importe quel appareil. Une fois envoyée, ton résultat s’y affiche quand l’équipe le publie.';
    action = <Button asChild><Link to={`/examens/${encodeURIComponent(slug)}/epreuve`}>Ouvrir mon épreuve</Link></Button>;
  } else {
    line = 'Ta demande n’a pas été retenue pour cet examen.';
  }

  return (
    <section aria-label="Mon inscription" className="mt-4 flex flex-col gap-3 rounded-card border border-gold-400/40 bg-gold-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-t1">{line}</p>
        {note && <p className="mt-1 text-sm text-t3">{note}</p>}
        {failure && <p role="alert" className="mt-1 text-sm text-error-ink">{failure}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
      <Dialog open={confirming} onOpenChange={(open) => { if (!busy) setConfirming(open); }}>
        <DialogContent>
          <DialogTitle className="font-display text-xl font-semibold text-t1">Commencer l’épreuve ?</DialogTitle>
          <DialogDescription className="text-sm text-t3">
            Tu disposes de {durationLabel(durationMinutes)}, et le décompte démarre maintenant. Tu peux sortir et revenir tant qu’il reste du temps. Tes réponses sont enregistrées au fur et à mesure.
            Quand tu quittes l’onglet ou qu’un collage est refusé, c’est noté. Une épreuve ne se commence qu’une fois.
          </DialogDescription>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Pas encore</Button>
            <Button disabled={busy} onClick={() => void start()}>{busy ? 'Démarrage…' : 'Commencer'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
