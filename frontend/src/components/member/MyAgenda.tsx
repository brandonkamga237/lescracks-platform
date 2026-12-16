import { Link } from 'react-router-dom';

import EventRow from '@/components/events/EventRow';
import DashSection from '@/components/member/DashSection';
import MyEventRow from '@/components/member/MyEventRow';
import { CalendarCheck } from '@/components/icons';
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
}

/** What is ahead for the member: what they are signed up for, else the next one they could join. */
export default function MyAgenda({ agenda, loading, failed, onRetry, suggestion }: MyAgendaProps) {
  const ahead = agenda ? [...agenda.live.map((event) => ({ event, tense: 'live' as const })), ...agenda.coming.map((event) => ({ event, tense: 'coming' as const }))] : [];

  return (
    <DashSection id="my-events-title" title="À venir pour toi" Icon={CalendarCheck} more={{ to: '/rendez-vous', label: 'Agenda' }}>
      {failed && <ErrorState title="Impossible de charger tes rendez-vous." onRetry={onRetry} />}
      {loading && !agenda && <RowsLoading rows={2} label="Chargement de tes rendez-vous…" />}
      {ahead.length > 0 && (
        <ul className="border-t border-line">
          {ahead.map(({ event, tense }) => <li key={event.id}><MyEventRow event={event} tense={tense} /></li>)}
        </ul>
      )}
      {agenda && ahead.length === 0 && (
        <>
          <p className="text-sm text-t3">
            Aucune inscription à venir.{' '}
            {suggestion ? 'Voici le prochain rendez-vous ouvert.' : <Link to="/rendez-vous" className="link">Voir les rendez-vous</Link>}
          </p>
          {suggestion && <ul className="mt-3 border-t border-line"><li><EventRow event={suggestion} dense /></li></ul>}
        </>
      )}
    </DashSection>
  );
}
