import { Fragment, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from '@/components/icons';

import TileGrid from '@/components/decor/TileGrid';
import NextEventPill from '@/components/events/NextEventPill';
import { Magnetic } from '@/components/motion/Magnetic';
import { SplitText } from '@/components/motion/SplitText';
import { Button } from '@/components/ui/button';
import { useBootDone } from '@/hooks/useBootDone';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { EventSummary } from '@/services/types';

const HIDDEN = { opacity: 0, y: 16, filter: 'blur(6px)' };
const SHOWN = { opacity: 1, y: 0, filter: 'blur(0px)' };
const arrive = (delay: number, ready: boolean) => ({ initial: HIDDEN, animate: ready ? SHOWN : HIDDEN, transition: { duration: 0.9, delay, ease: EASE } });

const TITLE_LEAD = 'The School of';
const TITLE_GOLD = 'AI-Driven Engineering';

/** A plain copy of the title laid exactly over it, for the echoes and the glint; screen readers skip it. */
function TitleCopy({ className, leadClassName, goldClassName }: { className?: string; leadClassName?: string; goldClassName?: string }) {
  return (
    <p aria-hidden="true" className={cn('pointer-events-none absolute inset-0 select-none font-display text-display-hero font-semibold', className)}>
      <span className={leadClassName}>{TITLE_LEAD}</span>{' '}
      <span className={cn('sm:block', goldClassName)}>
        {/* The title splits into unbreakable words: a plain copy must not break at the hyphen either. */}
        {TITLE_GOLD.split(' ').map((word, index) => <Fragment key={word}>{index > 0 && ' '}<span className="whitespace-nowrap">{word}</span></Fragment>)}
      </span>
    </p>
  );
}

interface HeroProps {
  nextEvent?: EventSummary;
  isSignedIn: boolean;
}

/** The promise, the next rendez-vous above it, and the way in. It recedes as the page scrolls past it. */
export default function Hero({ nextEvent, isSignedIn }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.86]);
  const opacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const glowY = useTransform(scrollYProgress, [0, 1], ['0%', '-40%']);
  // The promise tips back into the page as it leaves, like a title card folding away.
  const rotateX = useTransform(scrollYProgress, [0, 1], [0, 32]);
  // Two outline doubles of the title pull away from it, one up and one down, as it leaves.
  const echoUp = useTransform(scrollYProgress, [0, 1], [0, -170]);
  const echoDown = useTransform(scrollYProgress, [0, 1], [0, 170]);
  const echoOpacity = useTransform(scrollYProgress, [0, 0.12, 0.55], [0, 0.8, 0]);
  const ready = useBootDone();

  return (
    <section ref={ref} aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28">
      <motion.div aria-hidden="true" style={reduced ? undefined : { y: glowY }} className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60vh] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(212,175,55,0.10),transparent_70%)]" />
      <TileGrid fade="hero" spotlight />

      <motion.div style={reduced ? undefined : { scale, opacity, y, rotateX, transformPerspective: 1200 }} className="mx-auto w-full max-w-5xl origin-top px-4 text-center sm:px-8">
        {nextEvent && <motion.div {...arrive(0, ready)}><NextEventPill event={nextEvent} /></motion.div>}

        <div className="relative mt-8">
          {!reduced && (
            <>
              {/* On arrival the doubles close in on the title from above and below, and melt into it. */}
              <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" initial={{ opacity: 0, y: -56 }} animate={ready ? { opacity: [0, 0.9, 0], y: 0 } : undefined} transition={{ duration: 1.3, delay: 0.1, ease: EASE }}>
                <TitleCopy className="type-outline" />
              </motion.div>
              <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" initial={{ opacity: 0, y: 56 }} animate={ready ? { opacity: [0, 0.9, 0], y: 0 } : undefined} transition={{ duration: 1.3, delay: 0.1, ease: EASE }}>
                <TitleCopy className="type-outline" />
              </motion.div>
              <motion.div aria-hidden="true" style={{ y: echoUp, opacity: echoOpacity }} className="pointer-events-none absolute inset-0">
                <TitleCopy className="type-outline" />
              </motion.div>
              <motion.div aria-hidden="true" style={{ y: echoDown, opacity: echoOpacity }} className="pointer-events-none absolute inset-0">
                <TitleCopy className="type-outline" />
              </motion.div>
            </>
          )}
          <SplitText
            as="h1"
            id="hero-title"
            onMount
            play={ready}
            delay={0.15}
            parts={[TITLE_LEAD, { text: TITLE_GOLD, className: 'text-gold-400 sm:block' }]}
            className="relative text-display-hero font-semibold"
          />
          {ready && !reduced && <TitleCopy leadClassName="text-transparent" goldClassName="type-glint" />}
        </div>

        <motion.p {...arrive(0.25, ready)} className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-t3 sm:text-lg">
          Articles, tutoriels et rendez-vous pour devenir un ingénieur solide sur ses fondamentaux, qui travaille avec l’IA et construit avec elle.
        </motion.p>

        <motion.div {...arrive(0.37, ready)} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Magnetic className="w-full sm:w-auto">
            <Button asChild size="lg" className={cn('w-full', ready && 'btn-shine')}>
              <Link to={isSignedIn ? '/profil' : '/inscription'}>
                {isSignedIn ? 'Mon espace' : 'Créer mon compte'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </Magnetic>
          <Magnetic className="w-full sm:w-auto">
            <Button asChild size="lg" variant="secondary" className="w-full"><Link to="/blog">Lire le blog</Link></Button>
          </Magnetic>
        </motion.div>
      </motion.div>
    </section>
  );
}
