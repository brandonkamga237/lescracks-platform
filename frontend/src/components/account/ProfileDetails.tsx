import { useEffect, useState } from 'react';

import EditableSection from '@/components/account/EditableSection';
import PhoneField from '@/components/account/PhoneField';
import { useApi } from '@/hooks/useApi';
import { GOAL_LABEL, SITUATION_LABEL } from '@/lib/memberProfile';
import { countryName, displayPhone } from '@/lib/phone';
import { api } from '@/services/api';
import type { MemberGoal, MemberSituation, UserProfile } from '@/services/types';
import { fieldClass } from '@/components/ui/field';
import { cn } from '@/lib/utils';

interface ProfileDetailsProps {
  user: UserProfile;
  /** Reloads the session once a section is saved. */
  onSaved: () => Promise<void>;
}

/** A line's summary: what is filled in, or that nothing is yet. */
const summary = (parts: (string | false | null | undefined)[], empty = 'À compléter') => parts.filter(Boolean).join(' · ') || empty;

/** What the member tells us, as lines that each open, save and close on their own. */
export default function ProfileDetails({ user, onSaved }: ProfileDetailsProps) {
  const categories = useApi((signal) => api.categories(signal), []);
  const categoryName = (id: number) => categories.data?.find((category) => category.id === id)?.name;

  const [identity, setIdentity] = useState({ firstName: '', lastName: '', username: '' });
  const [about, setAbout] = useState<{ situation?: MemberSituation; goal?: MemberGoal; location: string; bio: string; interestIds: number[] }>({ location: '', bio: '', interestIds: [] });
  // '' when empty, null while what is typed is not a valid number yet.
  const [phone, setPhone] = useState<string | null>('');
  const [consent, setConsent] = useState(false);
  const [visibility, setVisibility] = useState({ publicBio: false, publicLocation: false, publicLinks: false });
  const [links, setLinks] = useState<Record<string, string>>({});
  const [newLink, setNewLink] = useState({ platform: '', url: '' });

  function reset() {
    setIdentity({ firstName: user.firstName, lastName: user.lastName, username: user.username ?? '' });
    setAbout({ situation: user.situation, goal: user.goal, location: user.location ?? '', bio: user.bio ?? '', interestIds: user.interestIds });
    setPhone(user.phone ?? '');
    setConsent(user.marketingConsent);
    setVisibility({ publicBio: user.publicBio, publicLocation: user.publicLocation, publicLinks: user.publicLinks });
    setLinks(user.socialLinks ?? {});
    setNewLink({ platform: '', url: '' });
  }
  // Every section starts from what is saved, and goes back to it when the session reloads.
  useEffect(reset, [user]);

  async function save(changes: Parameters<typeof api.updateProfile>[0]) {
    await api.updateProfile(changes);
    await onSaved();
  }

  const city = user.location ? `${user.location}${user.country ? `, ${countryName(user.country)}` : ''}` : user.country ? countryName(user.country) : null;
  const interests = user.interestIds.map(categoryName).filter(Boolean).join(', ');
  const shown = [user.publicBio && 'bio', user.publicLocation && 'ville', user.publicLinks && 'liens'].filter(Boolean).join(', ');
  const linkNames = Object.keys(user.socialLinks ?? {}).map((name) => name.charAt(0).toUpperCase() + name.slice(1)).join(', ');

  return (
    <div className="border-t border-line">
      <EditableSection id="informations" title="Identité" description="Ton nom tel qu’il apparaît sur LesCracks."
        onCancel={reset}
        onSave={() => {
          if (!identity.firstName.trim() || !identity.lastName.trim()) throw new Error('Renseigne ton prénom et ton nom.');
          return save({ firstName: identity.firstName.trim(), lastName: identity.lastName.trim(), username: identity.username.trim() });
        }}
        summary={summary([`${user.firstName} ${user.lastName}`.trim(), user.username && `@${user.username}`, user.email])}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="profile-firstName" className="text-sm font-medium text-t2">Prénom</label>
            <input id="profile-firstName" autoComplete="given-name" required value={identity.firstName} onChange={(event) => setIdentity({ ...identity, firstName: event.target.value })} className={fieldClass} /></div>
          <div><label htmlFor="profile-lastName" className="text-sm font-medium text-t2">Nom</label>
            <input id="profile-lastName" autoComplete="family-name" required value={identity.lastName} onChange={(event) => setIdentity({ ...identity, lastName: event.target.value })} className={fieldClass} /></div>
        </div>
        <div><label htmlFor="profile-username" className="text-sm font-medium text-t2">Nom d’utilisateur <span className="font-normal text-t4">(facultatif)</span></label>
          <input id="profile-username" value={identity.username} onChange={(event) => setIdentity({ ...identity, username: event.target.value })} className={fieldClass} /></div>
        <p className="text-xs text-t4">Ton adresse email ne peut pas être modifiée ici.</p>
      </EditableSection>

      <EditableSection id="a-propos" title="À propos de toi" description="Pour te proposer les bonnes ressources et les bons ateliers."
        onCancel={reset}
        onSave={() => save({ situation: about.situation, goal: about.goal, location: about.location.trim(), bio: about.bio.trim(), interestIds: about.interestIds })}
        summary={summary([user.situation && SITUATION_LABEL[user.situation], user.goal && GOAL_LABEL[user.goal], city, interests, user.bio])}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="profile-situation" className="text-sm font-medium text-t2">Situation</label>
            <select id="profile-situation" value={about.situation ?? ''} onChange={(event) => setAbout({ ...about, situation: (event.target.value || undefined) as MemberSituation | undefined })} className={fieldClass}>
              <option value="">Choisir</option>{(Object.entries(SITUATION_LABEL) as [MemberSituation, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></div>
          <div><label htmlFor="profile-goal" className="text-sm font-medium text-t2">Objectif</label>
            <select id="profile-goal" value={about.goal ?? ''} onChange={(event) => setAbout({ ...about, goal: (event.target.value || undefined) as MemberGoal | undefined })} className={fieldClass}>
              <option value="">Choisir</option>{(Object.entries(GOAL_LABEL) as [MemberGoal, string][]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></div>
        </div>
        <div><label htmlFor="profile-location" className="text-sm font-medium text-t2">Ville</label>
          <input id="profile-location" autoComplete="address-level2" value={about.location} onChange={(event) => setAbout({ ...about, location: event.target.value })} className={fieldClass} /></div>
        <div>
          <span className="text-sm font-medium text-t2">Centres d’intérêt</span>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Centres d’intérêt">
            {categories.data?.map((category) => {
              const on = about.interestIds.includes(category.id);
              return <button key={category.id} type="button" aria-pressed={on} disabled={!on && about.interestIds.length >= 10}
                onClick={() => setAbout({ ...about, interestIds: on ? about.interestIds.filter((id) => id !== category.id) : [...about.interestIds, category.id] })}
                className={`min-h-9 rounded-full border px-3.5 text-sm transition-colors disabled:opacity-40 ${on ? 'border-gold-400 bg-gold-400 font-medium text-black' : 'border-line-strong text-t2 hover:text-t1'}`}>{category.name}</button>;
            })}
          </div>
        </div>
        <div><label htmlFor="profile-bio" className="text-sm font-medium text-t2">Quelques mots sur toi</label>
          <textarea id="profile-bio" rows={3} maxLength={2000} value={about.bio} onChange={(event) => setAbout({ ...about, bio: event.target.value })} className={cn(fieldClass, 'h-auto py-3')} /></div>
      </EditableSection>

      <EditableSection id="contact" title="Téléphone" description="Jamais affiché publiquement."
        onCancel={reset}
        onSave={() => {
          if (phone === null) throw new Error('Ce numéro ne correspond pas au pays choisi. Corrige-le ou vide le champ.');
          return save({ phone, marketingConsent: consent });
        }}
        summary={summary([user.phone && displayPhone(user.phone), user.marketingConsent && 'Nouveautés par WhatsApp ou SMS'], 'Facultatif, non renseigné')}>
        <PhoneField value={phone ?? ''} onChange={setPhone} hint="Le pays de ton compte est déduit de l’indicatif." />
        <label className="flex items-start gap-3 text-sm text-t3">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#d4af37]" />
          <span>Recevoir les nouveautés par WhatsApp ou SMS.</span>
        </label>
      </EditableSection>

      <EditableSection id="profil-public" title="Profil public" description="Ce que voient les autres membres en cliquant sur ton nom. Ton nom, ta photo et tes badges y figurent toujours ; ton email et ton téléphone jamais."
        onCancel={reset}
        onSave={() => save(visibility)}
        summary={shown ? `Visible : nom, photo, badges, ${shown}` : 'Visible : nom, photo et badges'}>
        {([['publicBio', 'Montrer ma bio'], ['publicLocation', 'Montrer ma ville'], ['publicLinks', 'Montrer mes liens']] as const).map(([key, label]) => (
          <label key={key} className="flex items-center gap-3 text-sm text-t2">
            <input type="checkbox" checked={visibility[key]} onChange={(event) => setVisibility({ ...visibility, [key]: event.target.checked })} className="h-4 w-4 shrink-0 accent-[#d4af37]" />
            {label}
          </label>
        ))}
      </EditableSection>

      <EditableSection id="liens" title="Liens" description="LinkedIn, GitHub, portfolio…"
        onCancel={reset}
        onSave={() => {
          const all = newLink.platform.trim() && newLink.url.trim() ? { ...links, [newLink.platform.trim().toLowerCase()]: newLink.url.trim() } : links;
          return save({ socialLinks: all });
        }}
        summary={linkNames || 'Aucun lien pour l’instant'}>
        {Object.entries(links).map(([platform, url]) => (
          <div key={platform} className="flex items-center gap-2">
            <span className="w-20 shrink-0 truncate text-sm capitalize text-t2 sm:w-24">{platform}</span>
            <input type="url" aria-label={`Lien ${platform}`} value={url} onChange={(event) => setLinks({ ...links, [platform]: event.target.value })} className={cn(fieldClass, 'mt-0 min-w-0')} />
            <button type="button" onClick={() => { const next = { ...links }; delete next[platform]; setLinks(next); }} className="shrink-0 text-sm text-error-ink">Retirer</button>
          </div>
        ))}
        <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
          <input value={newLink.platform} onChange={(event) => setNewLink({ ...newLink, platform: event.target.value })} className={cn(fieldClass, 'mt-0')} placeholder="LinkedIn" aria-label="Nom du site" />
          <input type="url" value={newLink.url} onChange={(event) => setNewLink({ ...newLink, url: event.target.value })} className={cn(fieldClass, 'mt-0')} placeholder="https://…" aria-label="Adresse du lien" />
        </div>
      </EditableSection>
    </div>
  );
}
