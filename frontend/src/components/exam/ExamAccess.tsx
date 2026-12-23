import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import StickyActionBar from '@/components/common/StickyActionBar';
import { Users } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { durationLabel } from '@/lib/examSession';
import { participantsLabel } from '@/lib/participants';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { ExamRegistration } from '@/services/types';

interface ExamAccessProps {
  slug: string;
  title: string;
  durationMinutes: number;
  participants: number;
}

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

/** Where the visitor stands with this exam: sign in, then sit it. A member needs no one's leave. Administrators do not sit exams. */
export default function ExamAccess({ slug, title, durationMinutes, participants }: ExamAccessProps) {
  const { isSignedIn, isAdmin, user, signIn } = useSession();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inPage = useRef<HTMLDivElement>(null);
  const [confirming, setConfirming] = useState(false);
  const member = isSignedIn && !isAdmin;
  const mine = useApi((signal) => (member ? api.examRegistration(slug, signal) : Promise.resolve(undefined)), [slug, member], member ? `exam-registration:${slug}` : undefined);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [changed, setChanged] = useState<ExamRegistration | null>(null);
  if (isAdmin) return null;
  const registration = changed ?? mine.data ?? null;
  const people = participantsLabel(participants);

  async function act(action: () => Promise<ExamRegistration>, then?: (registration: ExamRegistration) => void) {
    setBusy(true);
    setFailure('');
    try {
      const next = await action();
      setChanged(next);
      then?.(next);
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

  // Signing up opens the access at once while a copy is free, so the confirmation to begin follows straight away.
  const takeIt = () => <Button type="button" disabled={busy} onClick={() => void act(() => api.registerForExam(slug), (next) => { if (next.status === 'OPEN') setConfirming(true); })}>Passer l’examen</Button>;
  let line: string;
  let note: string | null = null;
  let action: React.ReactNode = null;
  let secondary: React.ReactNode = null;
  if (!isSignedIn) {
    line = 'Ton compte LesCracks suffit pour passer cet examen.';
    action = <Button type="button" onClick={() => signIn(pathname)}>Se connecter</Button>;
  } else if (mine.loading && !changed) {
    line = 'Chargement de ton accès…';
  } else if (!registration || registration.status === 'WITHDRAWN') {
    if (user && !user.verified) {
      line = 'Confirme ton adresse e-mail pour passer cet examen : le lien t’a été envoyé à la création de ton compte.';
    } else {
      line = registration ? 'Tu avais renoncé à cet examen, mais tu peux toujours le passer quand tu veux.' : 'Tu peux passer cet examen dès maintenant, sans attendre l’accord de personne.';
      note = 'Si tu réussis, ton certificat a une page publique avec ton nom et les compétences validées.';
      action = takeIt();
    }
  } else if (registration.status === 'PENDING') {
    line = 'Toutes les copies sont prises pour le moment. L’équipe en prépare de nouvelles et t’écrit dès que la tienne est prête.';
    action = <Button type="button" variant="quiet" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Retirer ma demande</Button>;
  } else if (registration.status === 'OPEN') {
    // eslint-disable-next-line react-hooks/purity
    const waiting = registration.opensAt !== null && Date.now() < Date.parse(registration.opensAt);
    line = waiting
      ? `Ta prochaine tentative s’ouvre le ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(registration.opensAt as string))}, avec un autre sujet.`
      : registration.opensAt ? 'Ta prochaine tentative est ouverte, avec un autre sujet. Une fois lancé, le décompte ne s’arrête plus.'
        : 'Ton accès est ouvert. Commence quand tu es prêt, car le décompte ne s’arrête plus une fois lancé.';
    action = waiting ? <Button asChild variant="secondary"><Link to={`/examens/${encodeURIComponent(slug)}/epreuve`}>Voir mon résultat</Link></Button> : <Button type="button" disabled={busy} onClick={() => setConfirming(true)}>Commencer l’épreuve</Button>;
    if (!waiting) secondary = <Button type="button" variant="quiet" size="sm" disabled={busy} onClick={() => void act(() => api.withdrawFromExam(slug))}>Renoncer</Button>;
  } else if (registration.status === 'SITTING') {
    line = 'Tu as commencé cette épreuve. Rouvre-la tant qu’il reste du temps ; ton résultat s’y affichera ensuite.';
    action = <Button asChild><Link to={`/examens/${encodeURIComponent(slug)}/epreuve`}>Ouvrir mon épreuve</Link></Button>;
  } else {
    line = 'Ta demande n’a pas été retenue pour cet examen.';
  }

  return (
    <section aria-label="Mon inscription">
      <p className="text-sm leading-relaxed text-t2">{line}</p>
      {action && <div ref={inPage} className="mt-3 grid gap-1 [&>*]:w-full">{action}{secondary}</div>}
      {failure && <p role="alert" className="mt-2 text-sm text-error-ink">{failure}</p>}
      {note && <p className="mt-3 text-xs leading-relaxed text-t4">{note}</p>}
      {people && <p className="mt-3 flex items-center gap-2 text-[13px] text-t3"><Users className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />{people}</p>}
      {action && registration?.status !== 'PENDING' && (
        <StickyActionBar anchor={inPage} phoneOnly label="Passer cet examen">
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-t1">{title}</p>
          <div className="shrink-0">{action}</div>
        </StickyActionBar>
      )}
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
