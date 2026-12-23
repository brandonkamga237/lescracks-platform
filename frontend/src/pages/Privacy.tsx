import SEO from '@/components/common/SEO';
import LegalDocument, { type LegalSection } from '@/components/site/LegalDocument';

const SECTIONS: LegalSection[] = [
  {
    title: 'Données collectées',
    paragraphs: [
      'Lors de l\'inscription, nous collectons ton nom, ton adresse email et les informations de connexion. Ces données sont nécessaires au fonctionnement du service.',
      'Nous te demandons aussi, sans obligation, ton numéro de téléphone (le pays de ton compte est déduit de son indicatif), ta ville, ta situation (études, emploi, reconversion…), ton objectif et tes centres d\'intérêt. Tu peux les modifier ou les retirer à tout moment depuis ton profil.',
      'Nous enregistrons enfin, une seule fois, la page par laquelle tu es arrivé sur le site, la langue de ton navigateur et ton fuseau horaire.',
    ],
  },
  {
    title: 'Utilisation des données',
    paragraphs: [
      'Les données servent à gérer ton compte, à te donner accès aux contenus, à te proposer des ressources et des ateliers adaptés à ton profil, et à savoir où organiser les prochains rendez-vous. Si tu y consens, elles servent aussi à t\'envoyer la newsletter.',
      'Ton numéro de téléphone n\'est jamais affiché publiquement. Nous ne t\'écrivons par WhatsApp ou par SMS que si tu as coché la case prévue à cet effet ; tu peux la décocher à tout moment depuis ton profil.',
    ],
  },
  {
    title: 'Examens et certificats',
    paragraphs: [
      'Quand tu passes un examen, nous conservons tes réponses, les fichiers que tu déposes, ta déclaration d\'usage de l\'IA, les heures de tes réponses, les sorties de l\'onglet et les collages tentés pendant l\'épreuve, ainsi que la correction et son résultat. Ces données servent à corriger ton travail, à décider du résultat et à détecter la fraude. Elles ne sont lisibles que par toi et par l\'équipe qui corrige.',
      'Ton certificat a une page de vérification lisible par toute personne qui en a le lien ou le code, sans compte. Elle montre ton nom, l\'examen, la mention, la date, l\'échéance, les compétences évaluées, les étapes acquises ou à revoir, les conditions de passage (durée, sujet individuel), ta déclaration d\'usage de l\'IA et les remarques de l\'équipe. Ni la note chiffrée, ni tes réponses, ni tes fichiers, ni les réponses attendues n\'y figurent.',
      'Tu es prévenu avant de t\'inscrire à un examen que cette page existe. Elle demande aux moteurs de recherche de ne pas l\'indexer ; elle n\'est donc pas faite pour être trouvée, mais pour être montrée par toi. Une tentative échouée n\'a pas de page publique : seul toi la vois. Si le certificat est révoqué, ses détails ne s\'affichent plus.',
      'Tu peux demander la suppression de tes données d\'examen en contactant l\'équipe LesCracks. Un certificat déjà émis peut être retiré à ta demande, et l\'adresse qui y menait cesse alors de le montrer.',
    ],
  },
  { title: 'Partage et sécurité', paragraphs: ['Les données ne sont pas revendues. L\'accès aux informations est sécurisé et limité aux seules finalités du service.'] },
  { title: 'Droits des utilisateurs', paragraphs: ['Tu peux demander la modification ou la suppression de tes données à tout moment en contactant l\'équipe LesCracks.'] },
];

export default function Privacy() {
  return (
    <>
      <SEO title="Politique de confidentialité" description="Comment LesCracks protège et utilise tes données personnelles." url="/politique-confidentialite" />
      <LegalDocument title="Politique de confidentialité" lead="LesCracks respecte ta vie privée. Cette politique explique quelles données sont collectées, comment elles sont utilisées et comment elles sont protégées." sections={SECTIONS} />
    </>
  );
}
