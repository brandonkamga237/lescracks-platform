import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { COMMUNITY_URL } from '@/config/site';

/** The last call: join, or for a member, the community where the conversation goes on. */
export default function JoinCall({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section aria-labelledby="join-title" className="mx-auto w-full max-w-[1320px] border-t border-line px-4 py-10 sm:px-8 lg:py-20">
      <h2 id="join-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">{isSignedIn ? 'La conversation continue.' : 'Rejoins l’école.'}</h2>
      <p className="mt-3 max-w-lg text-t3">
        {isSignedIn
          ? 'Questions, entraide et annonces des rendez-vous, chaque jour sur WhatsApp.'
          : 'Un compte pour t’inscrire aux rendez-vous, garder tes attestations et recevoir les nouveaux articles.'}
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link to={isSignedIn ? '/profil' : '/inscription'}>
            {isSignedIn ? 'Mon espace' : 'Créer mon compte'}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" aria-label="Le groupe WhatsApp, nouvel onglet">
            Le groupe WhatsApp
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </Button>
      </div>
    </section>
  );
}
