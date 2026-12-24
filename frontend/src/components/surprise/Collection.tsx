import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import ShareButton from '@/components/common/ShareButton';
import GiftCard from '@/components/surprise/GiftCard';
import GiftDialog from '@/components/surprise/GiftDialog';
import Keeper from '@/components/surprise/Keeper';
import TakeAll from '@/components/surprise/TakeAll';
import { Button } from '@/components/ui/button';
import { PillTabs } from '@/components/ui/pill-tabs';
import { SearchField } from '@/components/ui/search-field';
import { useApi } from '@/hooks/useApi';
import { useTimeLeft, type SurpriseMoment } from '@/hooks/useSurprise';
import { useTaken } from '@/hooks/useTaken';
import { track } from '@/lib/analytics';
import { EASE } from '@/lib/motion';
import { saveWithBrowser } from '@/lib/saveFile';
import { filterItems, KIND_LABELS, shelvesOf, spokenTimeLeft } from '@/lib/surprise';
import type { SurpriseSource } from '@/lib/surpriseSource';
import { ApiError } from '@/services/http';
import type { SurpriseItem, SurpriseKind } from '@/services/types';

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-12 lg:grid-cols-4 xl:grid-cols-5';

function Loading() {
  return (
    <div role="status" aria-label="Chargement" className={GRID}>
      {Array.from({ length: 5 }, (_, index) => <div key={index} className="aspect-[3/4] animate-pulse rounded-card bg-yule-snow/[0.06] motion-reduce:animate-none" />)}
    </div>
  );
}

function ClosesIn({ moment }: { moment: SurpriseMoment }) {
  return <>La porte se referme dans {spokenTimeLeft(useTimeLeft(moment))}.</>;
}

interface CollectionProps {
  source: SurpriseSource;
  /** Absent in the preview, which has no hour. */
  moment?: SurpriseMoment;
  onReplay: () => void;
}

/** Behind the door: everything that is given, on shelves, one gift at a time or all at once. */
export default function Collection({ source, moment, onReplay }: CollectionProps) {
  const collection = useApi((signal) => source.load(signal), [source]);
  const items = useMemo(() => collection.data?.items ?? [], [collection.data]);
  const [domain, setDomain] = useState<string>();
  const [kind, setKind] = useState<SurpriseKind>();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<SurpriseItem | null>(null);
  const [taken, addTaken] = useTaken();
  const [failure, setFailure] = useState<string | null>(null);

  const domains = [...new Set(items.map((item) => item.domain).filter((name): name is string => Boolean(name)))];
  const kinds = [...new Set(items.map((item) => item.kind))];
  const found = filterItems(items, { domain, kind, search });
  const shelves = shelvesOf(found);
  const turns = new Map(found.map((item, index) => [item.id, index]));
  const size = items.reduce((sum, item) => sum + item.size, 0);

  async function take(item: SurpriseItem) {
    setFailure(null);
    try {
      await source.check();
      saveWithBrowser(source.file(item.id));
      addTaken([item.id]);
      track('Surprise, une ressource', { titre: item.title });
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : 'Le téléchargement n’a pas pu commencer. Vérifie ta connexion et réessaie.');
    }
  }

  const clear = () => { setDomain(undefined); setKind(undefined); setSearch(''); };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }}
      className="min-h-[100dvh] bg-yule-night font-geist text-yule-snow [background-image:radial-gradient(70rem_38rem_at_78%_-6rem,theme(colors.gold.400/0.22),transparent)] [background-repeat:no-repeat]">
      <div className="mx-auto max-w-[84rem] px-5 pb-24 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-3 pt-5 sm:pt-6">
          <Link to="/" aria-label="LesCracks, accueil"><LesCracksLogo height={32} className="w-auto" /></Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <Button type="button" variant="quiet" size="sm" onClick={onReplay} className="px-2 text-yule-frost hover:text-yule-snow">Revoir l’ouverture</Button>
            <ShareButton title="Une surprise de Noël chez LesCracks" text="LesCracks a ouvert une porte pour Noël, et elle se referme à minuit. Va voir ce qu’il y a derrière." path="/surprise" iconOnly className="[&>[role=dialog]]:bottom-auto [&>[role=dialog]]:top-full [&>[role=dialog]]:mt-2" />
          </div>
        </header>

        <section className="grid items-end gap-8 pb-12 pt-10 sm:pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <motion.div initial={{ y: 22 }} animate={{ y: 0 }} transition={{ duration: 1, ease: EASE }}>
            <h1 className="max-w-[12ch] text-balance font-display text-5xl font-bold leading-[0.98] tracking-tight sm:text-7xl">Tout ça, c’est pour toi.</h1>
            <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-yule-frost sm:text-lg">
              De quoi apprendre, creuser et construire jusqu’au prochain hiver. Prends ce qui te fait envie, ou repars avec tout. {moment && <ClosesIn moment={moment} />}
            </p>
            {items.length > 0 && <div className="mt-8"><TakeAll source={source} count={items.length} size={size} onTaken={() => { addTaken(items.map((item) => item.id)); track('Surprise, toute la collection'); }} /></div>}
          </motion.div>
          <Keeper mood="glad" className="hidden w-64 justify-self-end lg:block" />
        </section>

        {collection.loading && !collection.data ? <Loading /> : collection.error ? (
          <div role="alert" className="py-16 text-center">
            <p className="text-lg font-semibold">{collection.error.message}</p>
            <Button type="button" className="mt-6" onClick={collection.reload}>Réessayer</Button>
          </div>
        ) : items.length === 0 ? (
          <p role="status" className="py-16 text-center text-lg text-yule-frost">Les paquets arrivent. Reviens dans un petit moment.</p>
        ) : (
          <>
            {items.length > 5 && (
              <div className="mb-10 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <SearchField value={search} onChange={setSearch} label="Chercher un titre, un auteur, un sujet" className="flex-1 sm:max-w-md" />
                  {kinds.length > 1 && (
                    <select aria-label="Type de ressource" value={kind ?? ''} onChange={(event) => setKind((event.target.value || undefined) as SurpriseKind | undefined)}
                      className="h-11 rounded-control border-0 bg-yule-snow/[0.08] px-4 text-base text-yule-snow focus:outline-none focus:ring-2 focus:ring-gold-400/40 sm:h-12 sm:text-[15px] [&>option]:bg-yule-dusk">
                      <option value="">Tous les types</option>
                      {kinds.map((key) => <option key={key} value={key}>{KIND_LABELS[key]}</option>)}
                    </select>
                  )}
                </div>
                {domains.length > 1 && <PillTabs legend="Domaine" options={domains.map((name) => [name, name])} value={domain} onChange={setDomain} />}
              </div>
            )}
            {failure && !open && <p role="alert" className="mb-8 rounded-card bg-error/15 px-5 py-4 text-sm">{failure}</p>}
            {found.length === 0 ? (
              <div role="status" className="py-14 text-center">
                <p className="text-lg font-semibold">Rien ne correspond à cette recherche.</p>
                <Button type="button" variant="secondary" className="mt-5" onClick={clear}>Tout revoir</Button>
              </div>
            ) : (
              <div className="space-y-16 sm:space-y-20">
                {shelves.map((shelf) => (
                  <section key={shelf.domain} aria-label={shelf.domain}>
                    <h2 className="mb-6 flex items-baseline gap-3 font-display text-2xl font-bold sm:mb-8 sm:text-3xl">{shelf.domain}<span className="font-geist text-sm font-normal tracking-normal text-yule-frost">{shelf.items.length}</span></h2>
                    <ul className={GRID}>
                      {shelf.items.map((item) => (
                        <li key={item.id}>
                          <GiftCard item={item} cover={source.cover(item.id)} turn={turns.get(item.id) ?? 0} taken={taken.has(item.id)} onOpen={() => { setFailure(null); setOpen(item); }} onTake={() => void take(item)} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <GiftDialog item={open} cover={source.cover} failure={failure} onTake={(item) => void take(item)} onClose={() => setOpen(null)} />
    </motion.div>
  );
}
