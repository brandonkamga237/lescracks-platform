import SEO from '@/components/common/SEO';
import LegalDocument, { type LegalSection } from '@/components/site/LegalDocument';

const SECTIONS: LegalSection[] = [
  { title: 'Objet du service', paragraphs: ['LesCracks propose des articles, des rendez-vous, des cours et des examens autour de la technologie. L\'accès au catalogue est public ; certaines fonctionnalités nécessitent la création d\'un compte.'] },
  { title: 'Compte utilisateur', paragraphs: ['L\'utilisateur s\'engage à fournir des informations exactes et à maintenir la confidentialité de ses identifiants. Les comptes peuvent être suspendus en cas de non-respect des règles.'] },
  {
    title: 'Examens et certificats',
    paragraphs: [
      'Un examen est une épreuve chronométrée. Une tentative démarre une seule fois : une fois commencée, elle compte, même sans réponse, et le décompte est tenu par le serveur. Tes réponses s\'enregistrent au fur et à mesure et ce qui est enregistré est soumis quand le temps est écoulé.',
      'Chaque candidat reçoit une variante du sujet. Tu travailles seul sur ton sujet : donner ou recevoir ses réponses, ou se faire remplacer, est interdit et peut entraîner le refus du résultat ou le retrait du certificat.',
      'L\'usage d\'une IA n\'est pas interdit, il est déclaré. Avant de soumettre, tu indiques si tu en as utilisé une, où et comment. Une déclaration fausse est traitée comme une fraude.',
      'Pendant l\'épreuve, la plateforme enregistre les sorties de l\'onglet, les collages tentés et l\'heure de tes réponses. L\'écran qui précède l\'épreuve te l\'annonce. Ces éléments aident la correction à relire ton travail ; ils ne notent rien à eux seuls.',
      'Une réponse peut être corrigée par l\'équipe. Si une question est retirée parce qu\'elle était mal posée, les notes sont recalculées. Si tu penses qu\'un résultat est erroné, écris à l\'équipe LesCracks.',
      'Quand tu réussis, tu reçois un certificat à ton nom. Il est valable trois ans, puis affiché comme expiré. Il peut être révoqué si la fraude est établie ou si une erreur est découverte. Une page de vérification publique permet à n\'importe qui, avec le lien ou le code, de contrôler qu\'il est authentique : la politique de confidentialité dit ce qu\'elle montre.',
      'Le sujet, les variantes et les réponses attendues sont protégés. Ils ne peuvent être ni copiés, ni publiés, ni transmis, y compris après ta tentative.',
    ],
  },
  { title: 'Propriété intellectuelle', paragraphs: ['Les contenus publiés sur LesCracks sont protégés. Toute reproduction ou diffusion sans autorisation est interdite.'] },
  { title: 'Modification des conditions', paragraphs: ['LesCracks se réserve le droit de modifier les présentes conditions à tout moment. L\'utilisateur est invité à les consulter régulièrement.'] },
];

export default function Terms() {
  return (
    <>
      <SEO title="Conditions d'utilisation" description="Les conditions d'utilisation de la plateforme LesCracks." url="/conditions-utilisation" />
      <LegalDocument title="Conditions d'utilisation" lead="Les présentes conditions régissent l'utilisation de la plateforme LesCracks. En accédant au site, tu acceptes ces conditions dans leur intégralité." sections={SECTIONS} />
    </>
  );
}
