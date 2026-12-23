import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@/components/icons';

import SEO from '@/components/common/SEO';
import { ArrowCircle } from '@/components/ui/arrow-circle';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { SpaceHeader } from '@/components/ui/space-header';
import { COMMUNITY_URL, CONTACT_EMAIL } from '@/config/site';

const WAYS = [
  { title: 'Le blog', body: 'Des articles pour comprendre une notion, éviter un piège ou apprendre d’un retour d’expérience. Et bientôt, des cours complets.', to: '/blog' },
  { title: 'Les rendez-vous', body: 'Ateliers, webinaires et conférences pour pratiquer en groupe et poser tes questions en direct.', to: '/rendez-vous' },
  { title: 'Les cours', body: 'Des parcours pas à pas, avec des leçons à lire, à pratiquer et des questions pour vérifier ce que tu retiens.', to: '/cours' },
  { title: 'Les examens', body: 'Un travail réel en temps limité, corrigé par l’équipe. Si tu réussis, tu reçois un certificat que n’importe qui peut vérifier.', to: '/examens' },
  { title: 'La communauté', body: 'Apprendre seul, c’est difficile. La conversation continue sur WhatsApp, entre personnes qui partagent le même objectif.', href: COMMUNITY_URL },
] as const;

const ROW = 'group flex items-center gap-4 border-b border-line py-5';

/** About the work, not the founder: the promise, the ways in, then who to write to. */
export default function About() {
  return (
    <>
      <SEO title="À propos" description="LesCracks est une plateforme tech : un blog, des cours, des examens, des rendez-vous réguliers et une communauté qui apprend en faisant." url="/a-propos" />
      <SpaceHeader title="À propos" lead="Une plateforme pour apprendre la tech : des articles choisis, des rendez-vous pour pratiquer, une communauté qui avance ensemble." />

      <Container className="pb-20">
        <div className="max-w-3xl">
          <img src="/images/about.webp" alt="Un groupe réuni autour d’un ordinateur portable" className="h-40 w-full rounded-card object-cover sm:h-56" />

          <h2 className="mt-10 text-lg font-semibold tracking-tight">Quatre façons d’avancer</h2>
          <ul className="mt-4 border-t border-line">
            {WAYS.map((way) => {
              const body = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium tracking-tight transition-colors group-hover:text-gold-ink">{way.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-t3">{way.body}</span>
                  </span>
                  <ArrowCircle size="sm" />
                </>
              );
              return (
                <li key={way.title}>
                  {'href' in way
                    ? <a href={way.href} target="_blank" rel="noopener noreferrer" aria-label={`${way.title}, nouvel onglet`} className={ROW}>{body}</a>
                    : <Link to={way.to} className={ROW}>{body}</Link>}
                </li>
              );
            })}
          </ul>

          <div className="mt-10 flex flex-col gap-5 rounded-card border border-line p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <img src="/images/photo-brandon.jpeg" alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" loading="lazy" />
              <div className="min-w-0">
                <p className="font-semibold">Brandon Kamga</p>
                <p className="mt-0.5 text-sm text-t3">Fondateur</p>
              </div>
            </div>
            <Button asChild className="font-semibold"><a href={`mailto:${CONTACT_EMAIL}`}>Écrire à l’équipe<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a></Button>
          </div>
        </div>
      </Container>
    </>
  );
}
