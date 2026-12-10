import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from '@/components/icons';

import { Drift } from '@/components/motion/Drift';
import { Magnetic } from '@/components/motion/Magnetic';
import { ParallaxImage } from '@/components/motion/Parallax';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText, type TextPart } from '@/components/motion/SplitText';
import { Band } from '@/components/ui/band';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { COMMUNITY_URL, illustrationSrc } from '@/config/site';

const TITLE_CLASS = 'max-w-3xl text-[clamp(2.25rem,5.6vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.045em]';

/** An outline copy of the title that closes in on it from one side and fades into it; screen readers skip it. */
function TitleEcho({ parts, from }: { parts: TextPart[]; from: number }) {
  return (
    <Drift x={[from, 0]} y={[from / 3, 0]} opacity={[0.9, 0]} offset={['start end', 'start 0.45']} className="pointer-events-none absolute inset-0">
      <p aria-hidden="true" className={`type-outline select-none font-display ${TITLE_CLASS}`}>
        {parts.map((part) => (typeof part === 'string' ? part : part.text)).join(' ')}
      </p>
    </Drift>
  );
}

/** The last call: join, or for a member, the community where the conversation goes on. */
export default function JoinCall({ isSignedIn }: { isSignedIn: boolean }) {
  const reduced = useReducedMotion();
  const title: TextPart[] = isSignedIn ? ['La conversation', { text: 'continue.', className: 'text-gold-400' }] : ['Rejoins', { text: 'l’école.', className: 'text-gold-400' }];
  return (
    <Band overlap labelledBy="join-title" className="overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_70%_100%,rgba(245,184,61,0.10),transparent_70%)]" />
      <span className="pointer-events-none absolute right-[8%] top-1/2 hidden -translate-y-1/2 md:block">
        <ParallaxImage src={illustrationSrc('handshake')} rotate={-8} className="w-44 xl:w-60" />
      </span>
      <Container className="relative pb-24 pt-24 sm:pt-32">
        <Drift scale={[0.78, 1]} x={[-60, 0]} offset={['start end', 'start 0.45']} className="relative origin-left">
          {!reduced && (
            <>
              <TitleEcho parts={title} from={-140} />
              <TitleEcho parts={title} from={140} />
            </>
          )}
          <SplitText id="join-title" parts={title} className={`relative ${TITLE_CLASS}`} />
        </Drift>
        <Reveal>
          <p className="mt-6 max-w-lg text-lg text-white/55">
            {isSignedIn
              ? 'Questions, entraide et annonces des rendez-vous, chaque jour sur WhatsApp.'
              : 'Un compte pour t’inscrire aux rendez-vous, garder tes attestations et recevoir les nouveaux articles.'}
          </p>
        </Reveal>
        <Reveal className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Magnetic>
            <Button asChild size="lg" className="btn-shine">
              <Link to={isSignedIn ? '/profil' : '/inscription'}>
                {isSignedIn ? 'Mon espace' : 'Créer mon compte'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </Magnetic>
          <Magnetic>
            <Button asChild size="lg" variant="outline">
              <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" aria-label="Le groupe WhatsApp, nouvel onglet">
                Le groupe WhatsApp
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </Button>
          </Magnetic>
        </Reveal>
      </Container>
    </Band>
  );
}
