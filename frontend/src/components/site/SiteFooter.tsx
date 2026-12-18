import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, BadgeCheck } from '@/components/icons';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import ThemeChoice from '@/components/common/ThemeChoice';
import NewsletterSignup from '@/components/newsletter/NewsletterSignup';
import CertificateLookup from '@/components/recognition/CertificateLookup';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { PulseDot } from '@/components/ui/pulse-dot';
import { COMMUNITY_LINK, CONTACT_EMAIL, LEGAL_LINKS, SOCIAL_LINKS } from '@/config/site';
import { useClock } from '@/hooks/useClock';

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
  soon?: boolean;
}

const COLUMNS: Array<{ title: string; links: FooterLink[]; onPage?: boolean }> = [
  // The landing's footer moves through the landing, like its bar; the platform is entered through its calls to action.
  { title: 'Sur cette page', onPage: true, links: [{ label: 'Blog', href: '#blog' }, { label: 'Agenda', href: '#rendez-vous' }, { label: 'La plateforme', href: '#plateforme' }, { label: 'FAQ', href: '#faq' }] },
  { title: 'LesCracks', links: [{ label: 'À propos', to: '/a-propos' }, { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }] },
  { title: 'Légal', links: LEGAL_LINKS },
];

// 44px under a finger, and no less than 32px under a mouse.
const LINK = 'inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:text-t1 hover:underline [@media(pointer:fine)]:min-h-8';

function FooterLinkItem({ link }: { link: FooterLink }) {
  return (
    <li>
      {link.to ? <Link to={link.to} className={LINK}>{link.label}</Link> : <a href={link.href} className={LINK}>{link.label}</a>}
      {link.soon && <Badge className="ml-2">Bientôt</Badge>}
    </li>
  );
}

/** The site footer: what LesCracks stands for, the newsletter, the links and a certificate check. */
export default function SiteFooter() {
  const time = useClock('Africa/Douala');
  const reduced = useReducedMotion();

  return (
    <footer className="border-t border-line bg-page">
      <Container className="pt-10 sm:pt-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
          <div>
            <LesCracksLogo height={40} className="w-auto" />
            <p className="mt-6 text-2xl font-semibold tracking-tight">Learn. Engineer. <span className="text-gold-ink">Build with AI.</span></p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[COMMUNITY_LINK, ...SOCIAL_LINKS].map(({ label, href, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label}, nouvel onglet`} className="inline-flex h-11 items-center gap-2 rounded-control border border-line px-3.5 text-sm text-t1 transition-colors hover:border-line-strong">
                  <Icon className={label === COMMUNITY_LINK.label ? 'h-4 w-4 text-gold-ink' : 'h-4 w-4'} />
                  {label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-t4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="rounded-card border border-line bg-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold leading-snug tracking-tight">Les prochains rendez-vous et articles, dans ta boîte mail.</h2>
            <NewsletterSignup id="footer-email" />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 min-[360px]:grid-cols-2 border-t border-line pt-8 sm:mt-14 sm:pt-10 md:grid-cols-4 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.4fr)]">
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className={column.onPage ? 'hidden sm:block' : undefined}>
              <p className="text-sm font-medium text-t1">{column.title}</p>
              <ul className="mt-2 text-[15px] text-t3">
                {column.links.map((link) => <FooterLinkItem key={link.label} link={link} />)}
              </ul>
            </nav>
          ))}
          <div className="min-[360px]:col-span-2 md:col-span-1">
            <p className="flex items-center gap-2 text-sm font-medium text-t1"><BadgeCheck className="h-4 w-4 text-gold-ink" aria-hidden="true" />Vérifier un certificat</p>
            <p className="mb-4 mt-2 text-[13px] leading-relaxed text-t4">Chaque certificat et chaque attestation LesCracks porte un code unique. Saisis-le pour le consulter.</p>
            <CertificateLookup id="footer-certificate" />
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line py-5 sm:mt-12 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-t4">© {new Date().getFullYear()} LesCracks. Tous droits réservés.</p>
          <p className="flex items-center gap-2 text-sm text-t3">
            <PulseDot className="h-2 w-2" />
            Depuis Yaoundé · <time className="tabular-nums text-t1">{time}</time> <span className="text-t4">GMT+1</span>
          </p>
          <ThemeChoice className="self-start sm:self-auto" />
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })} className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-t2 transition-colors hover:text-t1 sm:self-auto">
            Haut de page<ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </Container>
    </footer>
  );
}
