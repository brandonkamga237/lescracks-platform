import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ShieldCheck } from '@/components/icons';

import AccountHeader from '@/components/account/AccountHeader';
import ProfileDetails from '@/components/account/ProfileDetails';
import NewsletterCard from '@/components/common/NewsletterCard';
import ThemeChoice from '@/components/common/ThemeChoice';
import InstallAppCard from '@/components/install/InstallAppCard';
import SEO from '@/components/common/SEO';
import DashSection from '@/components/member/DashSection';
import MyEventRow from '@/components/member/MyEventRow';
import BadgeList from '@/components/recognition/BadgeList';
import CertificateList from '@/components/recognition/CertificateList';
import { Container } from '@/components/ui/container';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { FIELD_LABEL } from '@/lib/memberProfile';
import { splitMyEvents } from '@/lib/myEvents';
import { fillClass } from '@/lib/progress';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import type { ProfileField } from '@/services/types';

/** Where each missing field of the completion gauge is filled in. */
const SECTION_OF: Partial<Record<ProfileField, string>> = {
  PHONE: 'contact', SITUATION: 'a-propos', INTERESTS: 'a-propos', GOAL: 'a-propos', CITY: 'a-propos', BIO: 'a-propos',
};

const PAST_SHOWN = 5;
const sinceFormat = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

/** A figure with its word in the singular or plural, or nothing at all when there is none to show. */
const counted = (value: number | undefined, word: string) => (value ? `${value} ${word}${value > 1 ? 's' : ''}` : null);

/** The member's profile: who they are, then only what they have actually done and earned. */
export default function Profile() {
  const { user, isAdmin, refresh } = useSession();
  const { hash } = useLocation();

  // A link from elsewhere (/profil#a-propos) lands on that section once the page has drawn it.
  useEffect(() => {
    if (!hash || !user) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    return () => cancelAnimationFrame(frame);
  }, [hash, user]);
  const mine = useApi((signal) => (user ? api.myEvents(signal) : Promise.resolve([])), [user?.id], `my-events:${user?.id}`);
  const certificates = useApi((signal) => (user ? api.myCertificates(signal) : Promise.resolve([])), [user?.id], `my-certificates:${user?.id}`);
  const badges = useApi((signal) => (user ? api.myBadges(signal) : Promise.resolve([])), [user?.id], `my-badges:${user?.id}`);

  const issued = certificates.data?.filter((certificate) => !certificate.revoked) ?? [];
  const past = mine.data ? splitMyEvents(mine.data).past.slice(0, PAST_SHOWN) : [];
  const figures = [
    counted(mine.data?.length, 'inscription'),
    counted(mine.data?.filter((event) => event.status === 'ATTENDED').length, 'participation'),
    counted(issued.length, 'attestation'),
    counted(badges.data?.length, 'badge'),
  ].filter(Boolean).join(' · ');

  return (
    <>
      <SEO title="Mon profil" description="Ton profil LesCracks : tes informations, tes attestations et tes badges." url="/profil" />
      <AccountHeader>
        {user && <p className="mt-0.5 text-sm text-t3">Membre depuis {sinceFormat.format(new Date(user.createdAt))}</p>}
        {figures && <p className="text-sm tabular-nums text-t3">{figures}</p>}
        {user && <Link to={`/membres/${user.id}`} className="-mb-2 inline-flex min-h-9 items-center gap-1 text-sm text-gold-ink underline-offset-4 hover:underline">Voir mon profil public<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>}
      </AccountHeader>

      {/* On a phone: what to edit, what was earned, then the settings. On a wide screen the proofs stand beside. */}
      <Container className="grid gap-x-12 gap-y-8 pb-16 pt-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          {user && user.completion < 100 && user.missing.length > 0 && (
            <div className="mb-3">
              <p className="text-sm text-t3">
                Profil complété à {user.completion} %. Il manque : {user.missing.map((field) => FIELD_LABEL[field].toLocaleLowerCase('fr')).join(', ')}.{' '}
                <a href={`#${SECTION_OF[user.missing[0]] ?? 'informations'}`} className="inline-flex items-center gap-1 text-gold-ink underline-offset-4 hover:underline">Compléter<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
              </p>
              <span aria-hidden="true" className="mt-2 block h-1 rounded-full bg-tint/10"><span className={cn('block h-full rounded-full bg-gold-400', fillClass(user.completion / 100))} /></span>
            </div>
          )}
            {user ? <ProfileDetails user={user} onSaved={refresh} /> : (
            <section className="border-y border-line py-4">
              <div className="flex items-start gap-3 text-sm leading-relaxed text-t3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
                <p>{isAdmin ? 'Tu utilises un compte administrateur. La gestion des contenus se fait dans l’administration.' : 'Tu es connecté avec un fournisseur externe. Ton identité se gère chez lui.'}</p>
              </div>
              {isAdmin && <Link to="/admin" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold-ink">Ouvrir l’administration<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
            </section>
          )}
        </div>

        <aside id="preuves" aria-label="Ce que tu as obtenu" className="grid min-w-0 scroll-mt-24 content-start gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {issued.length > 0 && <DashSection panel id="certificates-title" title="Mes attestations"><div className="-mb-2 mt-1"><CertificateList certificates={issued} /></div></DashSection>}
          {!!badges.data?.length && <DashSection panel id="badges-title" title="Mes badges"><div className="mt-3"><BadgeList badges={badges.data} /></div></DashSection>}
          {past.length > 0 && <DashSection panel id="past-title" title="Tes rendez-vous passés"><ul className="-mb-2 mt-1 [&>li:last-child>a]:border-b-0">{past.map((event) => <li key={event.id}><MyEventRow event={event} tense="past" /></li>)}</ul></DashSection>}
          {user && mine.data && certificates.data && badges.data && issued.length + badges.data.length + past.length === 0 && (
            <p className="rounded-card border border-line-soft bg-card p-4 text-sm leading-relaxed text-t3">Tes certificats, tes attestations et tes badges s’afficheront ici.</p>
          )}
        </aside>

        <section aria-label="Réglages" className="min-w-0 space-y-4 lg:col-start-1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <h2 className="text-base font-semibold tracking-tight">Thème</h2>
            <ThemeChoice />
          </div>
          <InstallAppCard />
          <NewsletterCard />
        </section>
      </Container>
    </>
  );
}
