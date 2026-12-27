import type { TraceStep } from '../extensions/panelText';
import { cn } from '@/lib/utils';

interface TraceStateProps {
  steps: TraceStep[];
  current: number;
}

/** What the program holds and what it has printed once the current step has run. */
export default function TraceState({ steps, current }: TraceStateProps) {
  const { values } = steps[current];
  const before = new Map(steps[current - 1]?.values.map(({ name, value }) => [name, value]));
  const printed = steps.slice(0, current + 1).map((step) => step.output).filter(Boolean);
  // The room is kept from the first step, so that the buttons never move under the finger.
  const prints = steps.filter((step) => step.output).length;
  const most = Math.max(...steps.map((step) => step.values.length));
  return (
    <div aria-live="polite" className="grid gap-3 px-4 pb-4 text-sm sm:px-5">
      {most > 0 && (
        <dl className="flex min-h-[3.75rem] flex-wrap content-start gap-2">
          {values.map(({ name, value }) => (
            <div key={name} className={cn('rounded-control px-3 py-2 transition-colors', before.get(name) === value ? 'bg-tint/[0.05]' : 'bg-gold-400/15')}>
              <dt className="font-mono text-xs text-t3">{name}</dt>
              <dd className="font-mono text-t1">{value || '…'}</dd>
            </div>
          ))}
        </dl>
      )}
      {prints > 0 && (
        <div>
          <p className="text-xs text-t3">Affiché à l’écran</p>
          <pre style={{ minHeight: `${prints * 1.5 + 1}rem` }} className="mt-1 overflow-x-auto rounded-control bg-noir-900 px-3 py-2 font-mono leading-6 text-t1">{printed.join('\n')}</pre>
        </div>
      )}
    </div>
  );
}
