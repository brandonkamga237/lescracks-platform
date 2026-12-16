import { Eye } from '@/components/icons';
import { VIEWS_SHOWN_FROM } from '@/lib/socialProof';

interface ViewCountProps {
  count: number;
  /** The full sentence, for the event page; cards show the eye and the figure only. */
  spelledOut?: boolean;
  className?: string;
}

/** How many different people opened the event, once there are enough to be worth saying. */
export default function ViewCount({ count, spelledOut = false, className = '' }: ViewCountProps) {
  if (count < VIEWS_SHOWN_FROM) return null;
  const figure = count.toLocaleString('fr-FR');
  const sentence = `${figure} personnes ont consulté ce rendez-vous`;
  return (
    <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`} title={sentence}>
      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {spelledOut ? sentence : <>{figure}<span className="sr-only"> {sentence.slice(figure.length + 1)}</span></>}
    </span>
  );
}
