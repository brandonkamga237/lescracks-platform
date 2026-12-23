import { Accordion, type AccordionItem } from '@/components/ui/accordion';
import { SectionHeading } from '@/components/ui/section-heading';
import { COMMUNITY_URL } from '@/config/site';

const QUESTIONS: AccordionItem[] = [
  { title: 'LesCracks, c’est pour qui ?', content: 'Pour celles et ceux qui veulent devenir de meilleurs ingénieurs : étudiants, développeurs en poste, personnes en reconversion. Tu viens pour un sujet et tu avances à ton rythme.' },
  { title: 'Faut-il s’intéresser à l’IA pour venir ?', content: 'Non. Tous nos contenus ne parlent pas d’IA : réseaux, systèmes, bases de données, architecture, cloud et sécurité restent le socle. Tu apprends ce que tu veux.' },
  { title: 'Comment se passent les rendez-vous ?', content: 'Chaque rendez-vous a sa page. Tu t’inscris depuis ton compte et il apparaît dans ton espace.' },
  { title: 'À quoi sert une attestation ?', content: 'Elle prouve ta participation. Son code unique permet à n’importe qui de la vérifier en ligne.' },
  { title: 'Comment se suivent les cours ?', content: 'Tu ouvres les leçons dans l’ordre ou à la carte, et des questions te permettent de vérifier ce que tu retiens. Ta progression est gardée dans ton compte.' },
  { title: 'Comment proposer un sujet ou intervenir ?', content: 'Écris-nous sur le groupe WhatsApp : un atelier, un article, un cours à partager.' },
];

/** The questions people ask before signing up. */
export default function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto grid w-full max-w-[1320px] scroll-mt-24 gap-6 border-t border-line px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 lg:py-20">
      <div>
        <SectionHeading id="faq-title" title="Questions fréquentes" />
        <p className="mt-4 max-w-sm text-sm text-t3">
          Une autre question ? Pose-la sur <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="link">WhatsApp</a>.
        </p>
      </div>
      <Accordion items={QUESTIONS} defaultOpen={null} />
    </section>
  );
}
