import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from '@/components/icons';

import SEO from '@/components/common/SEO';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Notice, TextField } from '@/components/ui/field';
import { SpaceHeader } from '@/components/ui/space-header';
import { TypeTag } from '@/components/ui/type-tag';
import { useSession } from '@/hooks/useSession';
import { track } from '@/lib/analytics';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';

/**
 * Courses are not built yet. The page states what is coming and collects the people who want
 * to know when it opens, through the newsletter they would get the announcement from anyway.
 */
export default function Formations() {
  const { isSignedIn, isAdmin } = useSession();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');

  async function notifyMe(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setState('busy');
    setError('');
    try {
      if (isSignedIn) await api.newsletterSubscribe();
      else await api.newsletterPublicSubscribe({ email: email.trim() });
      setState('done');
      track('Abonnement newsletter', { compte: isSignedIn ? 'membre' : 'visiteur', depuis: 'formations' });
    } catch (cause) {
      setState('idle');
      setError(cause instanceof ApiError ? cause.message : 'Impossible de joindre le serveur. Réessaie dans un instant.');
    }
  }

  const busy = state === 'busy' && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />;

  return (
    <>
      <SEO title="Cours" description="Les cours LesCracks arrivent : des parcours complets, étape par étape, pour passer à la pratique en tech." url="/cours" />
      <SpaceHeader title="Cours" meta={<TypeTag kind="course">Bientôt</TypeTag>} lead="Les cours sont en préparation : des parcours complets, leçon après leçon." />

      <Container className="pb-24">
        <div className="max-w-md border-t border-line pt-6">
          <h2 className="text-lg font-semibold tracking-tight">Sois prévenu à leur ouverture.</h2>
          {state === 'done' && <Notice tone="info" className="mt-5">{isSignedIn ? 'C’est noté : tu recevras l’annonce par email.' : 'Presque fini : confirme ton adresse avec le lien reçu par email.'}</Notice>}
          {state !== 'done' && isAdmin && <p className="mt-4 text-sm text-t3">L’annonce partira par la newsletter.</p>}
          {state !== 'done' && !isAdmin && isSignedIn && (
            <>
              <p className="mt-3 text-sm leading-relaxed text-t3">L’annonce partira par la newsletter. Un clic pour la recevoir.</p>
              <Button type="button" size="lg" onClick={() => void notifyMe()} disabled={state === 'busy'} className="mt-6 w-full font-semibold">{busy}Me prévenir</Button>
            </>
          )}
          {state !== 'done' && !isSignedIn && (
            <form onSubmit={(event) => void notifyMe(event)} className="mt-6 space-y-4">
              <TextField id="courses-email" label="Ton adresse email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              <Button type="submit" size="lg" disabled={state === 'busy'} className="w-full font-semibold">{busy}Me prévenir</Button>
            </form>
          )}
          {error && <Notice tone="error" className="mt-4">{error}</Notice>}
          <p className="mt-6 text-sm text-t3">En attendant, <Link to="/blog" className="text-gold-ink underline underline-offset-4">lis le blog</Link>.</p>
        </div>
      </Container>
    </>
  );
}
