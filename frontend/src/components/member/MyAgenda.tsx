import { Link } from 'react-router-dom';

import EventRow from '@/components/events/EventRow';
import DashSection from '@/components/member/DashSection';
import MyEventRow from '@/components/member/MyEventRow';
import { RowsLoading } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/states';
import type { MyAgenda as Agenda } from '@/lib/myEvents';
import type { EventSummary } from '@/services/types';

interface MyAgendaProps {
  agenda: Agenda | null;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  /** The platform's next rendez-vous, offered to a member who is signed up for none. */
  suggestion?: EventSummary;
  /** Closes a suggestion, or the news that nothing is planned; what the member signed up for is never closed. */
  onHide: () => void;
}

/** What is ahead for the member: what they are signed up for, else the next one they could join. */
export default function MyAgenda({ agenda, loading, failed, onRetry, suggestion, onHide }: MyAgendaProps) {
  const ahead = agenda ? [...agenda.live.map((event) => ({ event, tense: 'live' as const })), ...agenda.coming.map((event) => ({ event, tense: 'coming' as const }))] : [];

  return (
    <DashSection panel id="my-events-title" title={ahead.length === 0 && suggestion ? 'Prochain rendez-vous' : 'Tes rendez-vous'} more={{ to: '/rendez-vous', label: 'Tout voir' }} onHide={agenda && ahead.length === 0 ? onHide : undefined}>
      {failed && <ErrorState title="Impossible de charger tes rendez-vous." onRetry={onRetry} />}
      {loading && !agenda && <RowsLoading rows={1} label="Chargement de tes rendez-vous…" />}
      {ahead.length > 0 && <ul>{ahead.map(({ event, tense }) => <li key={event.id}><MyEventRow event={event} tense={tense} /></li>)}</ul>}
      {agenda && ahead.length === 0 && (suggestion
        ? <ul><li><EventRow event={suggestion} /></li></ul>
        : <p className="mt-2 text-[13px] leading-relaxed text-t3">Rien d’annoncé pour l’instant. Tu peux revoir <Link to="/rendez-vous?vue=passes" className="text-t2 underline underline-offset-4 hover:text-t1">ceux qui ont eu lieu</Link>.</p>)}
    </DashSection>
  );
}
