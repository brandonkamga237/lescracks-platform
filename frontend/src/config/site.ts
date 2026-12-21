import type { ComponentType } from 'react';

import { GitHubIcon, LinkedInIcon, YouTubeIcon } from '@/components/icons/BrandIcons';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';

export const COMMUNITY_URL = 'https://chat.whatsapp.com/BQvJNnAxAWw3NWCkqCfhQK';
export const CONTACT_EMAIL = 'contact@lescracks.com';

export interface SocialLink {
  label: string;
  href: string;
  Icon: ComponentType<{ className?: string }>;
}

export const COMMUNITY_LINK: SocialLink = { label: 'WhatsApp', href: COMMUNITY_URL, Icon: WhatsAppIcon };

export const YOUTUBE_CHANNEL_URL = 'https://youtube.com/@lescracks';

export const SOCIAL_LINKS: SocialLink[] = [
  { label: 'LinkedIn', href: 'https://linkedin.com/company/lescracks', Icon: LinkedInIcon },
  { label: 'GitHub', href: 'https://github.com/lescracks', Icon: GitHubIcon },
  { label: 'YouTube', href: YOUTUBE_CHANNEL_URL, Icon: YouTubeIcon },
];

export interface Space {
  label: string;
  to: string;
  /** File name in /images/illustrations, without the extension. */
  illustration: string;
  /** One line, for menus. */
  summary: string;
  /** Two or three sentences, for the page that presents the platform. */
  description: string;
  /** The call to open it; absent while the space is not open yet. */
  action?: string;
  soon?: boolean;
}

/** The spaces of the platform, in the order every menu and presentation shows them. */
export const SPACES: Space[] = [
  {
    label: 'Blog',
    to: '/blog',
    illustration: 'memo',
    summary: 'Notions et retours d’expérience',
    description: 'Des articles de praticiens : notions claires, retours d’expérience.',
    action: 'Lire le blog',
  },
  {
    label: 'Rendez-vous',
    to: '/rendez-vous',
    illustration: 'calendar',
    summary: 'Ateliers, webinaires et conférences',
    description: 'Ateliers et conférences, en ligne ou sur place. Chaque participation te vaut une attestation.',
    action: 'Voir l’agenda',
  },
  {
    label: 'Tutoriels',
    to: '/tutoriels',
    illustration: 'mic',
    summary: 'Apprendre en vidéo, pas à pas',
    description: 'Des tutoriels vidéo classés par thème : tu regardes, tu refais, tu comprends.',
    action: 'Voir les tutoriels',
  },
  {
    label: 'Cours',
    to: '/cours',
    illustration: 'cap',
    summary: 'Des parcours pas à pas',
    description: 'Des leçons à lire, à regarder et à pratiquer, avec des questions pour vérifier ce que tu retiens.',
    action: 'Voir les cours',
  },
  {
    label: 'Examens',
    to: '/examens',
    illustration: 'memo',
    summary: 'Prouve ce que tu sais faire',
    description: 'Un travail réel, en temps limité. Si tu réussis, tu reçois un certificat que n’importe qui peut vérifier.',
    action: 'Voir les examens',
  },
];

export const LEGAL_LINKS = [
  { label: 'Conditions d’utilisation', to: '/conditions-utilisation' },
  { label: 'Confidentialité', to: '/politique-confidentialite' },
];

export const illustrationSrc = (name: string) => `/images/illustrations/${name}.webp`;
