import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';

import LesCracksLogo from '@/components/common/LesCracksLogo';
import ShareButton from '@/components/common/ShareButton';
import GiftCard from '@/components/surprise/GiftCard';
import GiftDialog from '@/components/surprise/GiftDialog';
import Keeper from '@/components/surprise/Keeper';
import PageTurner from '@/components/surprise/PageTurner';
import TakeAll from '@/components/surprise/TakeAll';
import { Button } from '@/components/ui/button';
import { SearchField } from '@/components/ui/search-field';
import { useApi } from '@/hooks/useApi';
import { useBox } from '@/hooks/useBox';
import { useTimeLeft, type SurpriseMoment } from '@/hooks/useSurprise';
import { useTaken } from '@/hooks/useTaken';
import { track } from '@/lib/analytics';
import { EASE } from '@/lib/motion';
import { saveWithBrowser } from '@/lib/saveFile';
import { filterItems, KIND_LABELS, shelfPage, shelvesOf, spokenTimeLeft } from '@/lib/surprise';
import type { SurpriseSource } from '@/lib/surpriseSource';
import { ApiError } from '@/services/http';
import type { SurpriseItem, SurpriseKind } from '@/services/types';

const SELECT = 'h-11 min-w-0 flex-1 rounded-control border-0 bg-yule-snow/[0.08] px-3 text-base text-yule-snow [text-overflow:ellipsis] focus:outline-none focus:ring-2 focus:ring-gold-400/40 sm:h-12 sm:flex-none sm:px-4 sm:text-[15px] [&>option]:bg-yule-dusk';

/** A finger that travels this far across the shelf turns the page. */
const SWIPE = 50;

function ClosesIn({ moment }: { moment: SurpriseMoment }) {
  return <>La porte se referme dans {spokenTimeLeft(useTimeLeft(moment))}.</>;
}

interface CollectionProps {
  source: SurpriseSource;
  /** Absent in the preview, which has no hour. */
  moment?: SurpriseMoment;
  onReplay: () => void;
}

/**
 * Behind the door: everything that is given, one gift at a time or all at once. It holds in the
 * window whatever its size: what does not fit is on the next page, nothing scrolls.
 */
export default function Collection({ source, moment, onReplay }: CollectionProps) {
  const collection = useApi((signal) => source.load(signal), [source]);
  const items = useMemo(() => collection.data?.items ?? [], [collection.data]);
  const [domain, setDomain] = useState<string>();
  const [kind, setKind] = useState<SurpriseKind>();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<SurpriseItem | null>(null);
  const [page, setPage] = useState(0);
  const [forward, setForward] = useState(true);
  const [torn, setTorn] = useState<ReadonlySet<number>>(new Set());
  const [measure, room] = useBox();
  const [taken, addTaken] = useTaken();
  const [failure, setFailure] = useState<string | null>(null);

  const domains = [...new Set(items.map((item) => item.domain).filter((name): name is string => Boolean(name)))];
  const kinds = [...new Set(items.map((item) => item.kind))];
  const found = filterItems(items, { domain, kind, search });
  const shelf = shelvesOf(found).flatMap((held) => held.items);
  const layout = shelfPage(room.width, room.height, shelf.length);
  const held = layout.columns * layout.rows;
  const pages = Math.max(1, Math.ceil(shelf.length / held));
  // A narrower window or a new filter leaves fewer pages than the one that was open.
  const current = Math.min(page, pages - 1);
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

  function turn(next: number) {
    if (next < 0 || next >= pages || next === current) return;
    setForward(next > current);
    setPage(next);
  }

  function swiped(event: PointerEvent, { offset }: PanInfo) {
    if (event.pointerType !== 'mouse' && Math.abs(offset.x) > SWIPE && Math.abs(offset.x) > Math.abs(offset.y)) turn(current + (offset.x < 0 ? 1 : -1));
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (open || (event.target as HTMLElement).closest('input, select, [role=dialog]')) return;
      if (event.key === 'ArrowRight') turn(current + 1);
      if (event.key === 'ArrowLeft') turn(current - 1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const narrow = (change: () => void) => { change(); setPage(0); };
  const clear = () => { setPage(0); setDomain(undefined); setKind(undefined); setSearch(''); };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }}
      className="h-full overflow-hidden bg-yule-night font-geist text-yule-snow [background-image:radial-gradient(70rem_38rem_at_78%_-6rem,theme(colors.gold.400/0.22),transparent)] [background-repeat:no-repeat]">
      <div className="mx-auto flex h-full max-w-[96rem] flex-col gap-3 px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:gap-5 sm:px-8 sm:pb-6 sm:pt-5 lg:px-12 short:gap-2 short:pb-2 short:pt-2">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <Link to="/" aria-label="LesCracks, accueil"><LesCracksLogo height={32} className="w-auto" /></Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <Button type="button" variant="quiet" size="sm" onClick={onReplay} className="px-2 text-yule-frost hover:text-yule-snow">Revoir l’ouverture</Button>
            <ShareButton title="Une surprise de Noël chez LesCracks" text="LesCracks a ouvert une porte pour Noël, et elle se referme à minuit. Va voir ce qu’il y a derrière." path="/surprise" iconOnly className="[&>[role=dialog]]:bottom-auto [&>[role=dialog]]:top-full [&>[role=dialog]]:mt-2" />
          </div>
        </header>

        <section className="flex shrink-0 items-end justify-between gap-6 short:sr-only">
          <motion.div className="min-w-0" initial={{ y: 22 }} animate={{ y: 0 }} transition={{ duration: 1, ease: EASE }}>
            <h1 className="font-display text-[min(1.75rem,7.4vw)] font-bold leading-none tracking-tight sm:text-5xl lg:text-6xl">Tout ça, c’est pour toi.</h1>
            <p className="mt-2 text-sm text-yule-frost sm:mt-3 sm:text-lg">
              <span className="hidden sm:inline">Prends ce qui te fait envie, ou repars avec tout. </span>{moment ? <ClosesIn moment={moment} /> : <span className="sm:hidden">Prends ce qui te fait envie.</span>}
            </p>
          </motion.div>
          <Keeper mood="glad" className="-mb-2 -mt-10 hidden w-28 shrink-0 lg:block" />
        </section>

        {items.length > 5 && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:gap-3 short:hidden">
            <SearchField value={search} onChange={(value) => narrow(() => setSearch(value))} label="Titre, auteur ou sujet" className="flex-1 sm:max-w-md" />
            {(kinds.length > 1 || domains.length > 1) && (
              <div className="flex min-w-0 gap-2 sm:gap-3">
                {domains.length > 1 && (
                  <select aria-label="Domaine" value={domain ?? ''} onChange={(event) => narrow(() => setDomain(event.target.value || undefined))} className={SELECT}>
                    <option value="">Domaines</option>
                    {domains.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                )}
                {kinds.length > 1 && (
                  <select aria-label="Type de ressource" value={kind ?? ''} onChange={(event) => narrow(() => setKind((event.target.value || undefined) as SurpriseKind | undefined))} className={SELECT}>
                    <option value="">Types</option>
                    {kinds.map((key) => <option key={key} value={key}>{KIND_LABELS[key]}</option>)}
                  </select>
                )}
              </div>
            )}
          </div>
        )}
        {failure && !open && <p role="alert" className="shrink-0 rounded-card bg-error/15 px-4 py-3 text-sm">{failure}</p>}

        <motion.div ref={measure} onPanEnd={swiped} className="relative min-h-0 flex-1 [touch-action:pinch-zoom]">
          {collection.loading && !collection.data ? <div role="status" aria-label="Chargement" className="h-full animate-pulse rounded-card bg-yule-snow/[0.05] motion-reduce:animate-none" /> : collection.error ? (
            <div role="alert" className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-lg font-semibold">{collection.error.message}</p>
              <Button type="button" className="mt-6" onClick={collection.reload}>Réessayer</Button>
            </div>
          ) : items.length === 0 ? (
            <p role="status" className="flex h-full items-center justify-center text-center text-lg text-yule-frost">Les paquets arrivent. Reviens dans un petit moment.</p>
          ) : found.length === 0 ? (
            <div role="status" className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-lg font-semibold">Rien ne correspond à cette recherche.</p>
              <Button type="button" variant="secondary" className="mt-5" onClick={clear}>Tout revoir</Button>
            </div>
          ) : room.width > 0 && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul key={current} aria-label="Les cadeaux" className="grid h-full content-center justify-between"
                style={{ gridTemplateColumns: `repeat(${layout.columns}, ${layout.card}px)`, gap: layout.gap }}
                initial={{ opacity: 0, x: forward ? 40 : -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.3, ease: EASE }}>
                {shelf.slice(current * held, (current + 1) * held).map((item, index) => (
                  <li key={item.id} className="min-w-0">
                    <GiftCard item={item} cover={source.cover(item.id)} turn={index} wrapped={!torn.has(item.id)} onTorn={() => setTorn((seen) => new Set(seen).add(item.id))} taken={taken.has(item.id)}
                      onOpen={() => { setFailure(null); setOpen(item); }} onTake={() => void take(item)} />
                  </li>
                ))}
              </motion.ul>
            </AnimatePresence>
          )}
        </motion.div>

        {items.length > 0 && (
          <footer className="flex shrink-0 items-end justify-between gap-4">
            <PageTurner page={current} pages={pages} onTurn={turn} what="Pages de la collection" className="h-12" />
            <TakeAll source={source} count={items.length} size={size} onTaken={() => { addTaken(items.map((item) => item.id)); track('Surprise, toute la collection'); }} />
          </footer>
        )}
      </div>
      <GiftDialog item={open} cover={source.cover} failure={failure} onTake={(item) => void take(item)} onClose={() => setOpen(null)} />
    </motion.div>
  );
}
