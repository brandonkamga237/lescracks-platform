import { Fragment, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

import { Container } from '@/components/ui/container';
import { cn } from '@/lib/utils';

const MANIFESTO = [
  { text: 'Maîtriser les fondamentaux.', accent: false },
  { text: 'Intégrer l’IA.', accent: false },
  { text: 'Construire des systèmes intelligents.', accent: true },
];

// Side by side and unnumbered: a philosophy the school holds, never a path a learner must follow.
const IDEAS = [
  { name: 'Les fondamentaux', text: 'Réseaux, systèmes, algorithmique, bases de données, architecture, cloud, sécurité : le socle qui ne se démode pas.' },
  { name: 'AI-assisted Engineering', text: 'Faire de l’IA un levier de productivité dans l’exercice de ton métier.' },
  { name: 'AI-integrated Engineering', text: 'Intégrer des capacités d’IA dans les applications, les systèmes et les processus que tu conçois.' },
  { name: 'AI Systems Engineering', text: 'Concevoir, déployer et faire vivre des systèmes d’IA : agents, architectures LLM, pipelines, évaluation, observabilité.' },
];

const WORDS = MANIFESTO.flatMap(({ text, accent }) => text.split(' ').map((word) => ({ word, accent })));

// The words light up over the first part of the pinned scroll; the closing line takes the rest.
const LIT_BY = 0.78;

interface WordProps {
  progress: MotionValue<number>;
  range: [number, number];
  accent: boolean;
  still: boolean;
  children: ReactNode;
}

function Word({ progress, range, accent, still, children }: WordProps) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const y = useTransform(progress, range, ['0.18em', '0em']);
  return <motion.span style={still ? undefined : { opacity, y }} className={cn('inline-block', accent && 'text-gold-400')}>{children}</motion.span>;
}

interface IdeaCardProps {
  name: string;
  text: string;
}

/** Tips up from below the page as it scrolls in; cards on one row arrive together. */
function IdeaCard({ name, text }: IdeaCardProps) {
  const ref = useRef<HTMLLIElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.62'] });
  const y = useTransform(scrollYProgress, [0, 1], [110, 0]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.55], [0, 1]);

  return (
    <motion.li ref={ref} style={reduced ? undefined : { y, rotateX, opacity, transformPerspective: 900 }} className="rounded-3xl border border-white/10 bg-noir-900 p-7 sm:p-8">
      <span aria-hidden="true" className="block h-px w-10 bg-gold-400" />
      <h3 className="mt-6 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{name}</h3>
      <p className="mt-3 leading-relaxed text-white/60">{text}</p>
    </motion.li>
  );
}

/**
 * What the school believes. The manifesto holds the screen while the scroll lights it word by
 * word, then the four ideas rise in side by side.
 */
export default function Philosophy() {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end end'] });
  const closingOpacity = useTransform(scrollYProgress, [LIT_BY, 0.95], [0, 1]);
  const closingY = useTransform(scrollYProgress, [LIT_BY, 0.95], [20, 0]);
  // A slow push in, as a camera would, while the words light up.
  const scale = useTransform(scrollYProgress, [0, LIT_BY], [0.92, 1]);

  return (
    <section id="philosophie" aria-labelledby="philosophy-title" className="relative">
      <div ref={stage} className={reduced ? 'pb-16 pt-24 sm:pt-32' : 'h-[260vh]'}>
        <div className={reduced ? undefined : 'sticky top-0 flex h-[100svh] items-center overflow-hidden pt-20'}>
          <motion.div style={reduced ? undefined : { scale }} className="w-full origin-left">
            <Container>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold-400 sm:text-sm">Ce qui nous guide</p>
              <h2 id="philosophy-title" className="mt-6 max-w-5xl text-display-hero font-semibold">
                {WORDS.map(({ word, accent }, index) => (
                  <Fragment key={index}>
                    <Word progress={scrollYProgress} range={[(index / WORDS.length) * LIT_BY, ((index + 1) / WORDS.length) * LIT_BY]} accent={accent} still={reduced}>{word}</Word>{' '}
                  </Fragment>
                ))}
              </h2>
              <motion.p style={reduced ? undefined : { opacity: closingOpacity, y: closingY }} className="mt-8 max-w-xl text-lg leading-relaxed text-white/60">
                Tout ne parle pas d’IA ici. Tout sert à devenir un meilleur ingénieur, dans un métier que l’IA transforme.
              </motion.p>
            </Container>
          </motion.div>
        </div>
      </div>

      <Container className="pb-24 sm:pb-32">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {IDEAS.map((idea) => <IdeaCard key={idea.name} name={idea.name} text={idea.text} />)}
        </ul>
      </Container>
    </section>
  );
}
