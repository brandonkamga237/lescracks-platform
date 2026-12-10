import { Drift } from '@/components/motion/Drift';
import { ParallaxImage } from '@/components/motion/Parallax';
import { Reveal } from '@/components/motion/Reveal';
import { Accordion, type AccordionItem } from '@/components/ui/accordion';
import { Band } from '@/components/ui/band';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { COMMUNITY_URL, illustrationSrc } from '@/config/site';

const QUESTIONS: AccordionItem[] = [
  { title: 'LesCracks, c’est pour qui ?', content: 'Pour celles et ceux qui veulent devenir de meilleurs ingénieurs : étudiants, développeurs en poste, personnes en reconversion. Tu viens pour un sujet et tu avances à ton rythme.' },
  { title: 'Faut-il s’intéresser à l’IA pour venir ?', content: 'Non. Tous nos contenus ne parlent pas d’IA : réseaux, systèmes, bases de données, architecture, cloud et sécurité restent le socle. Tu apprends ce que tu veux.' },
  { title: 'Comment se passent les rendez-vous ?', content: 'Chaque rendez-vous a sa page. Tu t’inscris depuis ton compte et il apparaît dans ton espace.' },
  { title: 'À quoi sert une attestation ?', content: 'Elle prouve ta participation. Son code unique permet à n’importe qui de la vérifier en ligne.' },
  { title: 'Quand arrivent les cours ?', content: 'Les premiers parcours sont en préparation, annoncés ici et dans la newsletter.' },
  { title: 'Comment proposer un sujet ou intervenir ?', content: 'Écris-nous sur le groupe WhatsApp : un atelier, un article, un tutoriel à partager.' },
];

/** The questions people ask before signing up. */
export default function Faq() {
  return (
    <Band id="faq" tone="ivory" labelledBy="faq-title">
      <Container className="grid gap-12 pb-32 pt-20 sm:pt-28 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <SectionHeading id="faq-title" tone="light" eyebrow="FAQ" title={['Questions fréquentes']} />
          <Reveal>
            <p className="mt-6 max-w-sm text-black/60">
              Une autre question ? Pose-la sur <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-black underline decoration-black/25 underline-offset-4 hover:decoration-black">WhatsApp</a>.
            </p>
          </Reveal>
          <ParallaxImage src={illustrationSrc('speech')} rotate={10} className="mt-12 hidden w-48 lg:block" />
        </div>
        <Drift y={[120, 0]} opacity={[0, 1]} offset={['start end', 'start 0.6']}><Accordion items={QUESTIONS} tone="light" /></Drift>
      </Container>
    </Band>
  );
}
