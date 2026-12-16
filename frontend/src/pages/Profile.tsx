import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Award, Lock, ShieldCheck } from '@/components/icons';

import AvatarPicker from '@/components/account/AvatarPicker';
import ProfileDetails from '@/components/account/ProfileDetails';
import NewsletterCard from '@/components/common/NewsletterCard';
import ThemeChoice from '@/components/common/ThemeChoice';
import InstallAppCard from '@/components/install/InstallAppCard';
import SEO from '@/components/common/SEO';
import MyEventRow from '@/components/member/MyEventRow';
import BadgeList from '@/components/recognition/BadgeList';
import { Button } from '@/components/ui/button';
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
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

/** A figure with its word in the singular or plural, or nothing at all when there is none to show. */
const counted = (value: number | undefined, word: string) => (value ? `${value} ${word}${value > 1 ? 's' : ''}` : null);

/** The member's profile: who they are, then only what they have actually done and earned. */
export default function Profile() {
  const { name, user, isAdmin, refresh } = useSession();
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

  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : name || 'Ton compte';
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
      <Container className="pb-20 pt-8 sm:pt-10">
        <div className="max-w-3xl space-y-10">
          <header>
            <div className="flex min-w-0 items-center gap-5">
              <AvatarPicker name={name} avatarUrl={user?.avatarUrl} onChanged={refresh} />
              <div className="min-w-0">
                <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">{fullName}</h1>
                {user && <p className="mt-1 text-sm text-t3">Membre depuis {sinceFormat.format(new Date(user.createdAt))}</p>}
                {figures && <p className="mt-1 text-sm tabular-nums text-t2">{figures}</p>}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {user && <Button asChild size="sm" variant="secondary"><Link to={`/membres/${user.id}`}>Mon profil public<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link></Button>}
              <Button asChild size="sm" variant="secondary"><Link to="/profil/securite"><Lock className="h-4 w-4" aria-hidden="true" />Sécurité</Link></Button>
            </div>
            {user && user.completion < 100 && user.missing.length > 0 && (
              <div className="mt-6">
                <p className="text-sm text-t3">
                  Profil complété à {user.completion} %. Il manque : {user.missing.map((field) => FIELD_LABEL[field].toLocaleLowerCase('fr')).join(', ')}.{' '}
                  <a href={`#${SECTION_OF[user.missing[0]] ?? 'informations'}`} className="inline-flex items-center gap-1 text-gold-ink underline-offset-4 hover:underline">Compléter<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
                </p>
                <span aria-hidden="true" className="mt-2 block h-1 rounded-full bg-tint/10"><span className={cn('block h-full rounded-full bg-gold-400', fillClass(user.completion / 100))} /></span>
              </div>
            )}
          </header>

          {!!badges.data?.length && (
            <section aria-labelledby="badges-title">
              <h2 id="badges-title" className="mb-3 text-lg font-semibold tracking-tight">Mes badges</h2>
              <BadgeList badges={badges.data} />
            </section>
          )}

          {issued.length > 0 && (
            <section aria-labelledby="certificates-title">
              <h2 id="certificates-title" className="mb-3 text-lg font-semibold tracking-tight">Mes attestations</h2>
              <ul className="border-t border-line">
                {issued.map((certificate) => (
                  <li key={certificate.code} className="border-b border-line">
                    <Link to={`/attestations/${certificate.code}`} className="group flex items-center gap-3 py-3">
                      <Award className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium first-letter:uppercase group-hover:text-gold-ink">{certificate.title}</span>
                        {certificate.issuedAt && <span className="block text-xs text-t4">Délivrée le {dateFormat.format(new Date(certificate.issuedAt))}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {past.length > 0 && (
            <section aria-labelledby="past-title">
              <h2 id="past-title" className="mb-3 text-lg font-semibold tracking-tight">Tes rendez-vous passés</h2>
              <ul className="border-t border-line">
                {past.map((event) => <li key={event.id}><MyEventRow event={event} tense="past" /></li>)}
              </ul>
            </section>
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

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <h2 className="text-base font-semibold tracking-tight">Thème</h2>
              <ThemeChoice />
            </div>
            <InstallAppCard />
            <NewsletterCard />
          </div>
        </div>
      </Container>
    </>
  );
}
