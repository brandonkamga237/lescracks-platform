import { usualText } from '@/lib/dashboardNotes';
import { cn } from '@/lib/utils';
import type { Verdict, WeeklyMetric } from '@/services/types';

const VERDICT: Record<Verdict, { label: string; style: string }> = {
  ABOVE: { label: 'En hausse nette', style: 'border-success/40 text-success-ink' },
  BELOW: { label: 'En baisse nette', style: 'border-error/40 text-error-ink' },
  NORMAL: { label: 'Dans la normale', style: 'border-line text-t3' },
  TOO_EARLY: { label: 'Pas assez d’historique', style: 'border-line-soft text-t4' },
};

const count = (value: number) => value.toLocaleString('fr-FR');

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  return <span className={cn('inline-block whitespace-nowrap rounded border px-2 py-0.5 text-xs', VERDICT[verdict].style)}>{VERDICT[verdict].label}</span>;
}

/** One bar a week, the current one in amber; an unmeasured week is a mark on the baseline, not a zero. */
export function WeekBars({ metric, label, className }: { metric: WeeklyMetric; label: string; className?: string }) {
  const highest = Math.max(1, ...metric.weeks.map((value) => value ?? 0));
  const spoken = metric.weeks.map((value) => value ?? 'non mesuré').join(', ');
  return (
    <div role="img" aria-label={`${label}, semaine par semaine : ${spoken}`} className={cn('flex h-12 items-end gap-1', className)}>
      {metric.weeks.map((value, index) => (
        <span key={index} style={value === null ? undefined : { height: `${Math.max(4, (value / highest) * 100)}%` }}
          className={cn('min-w-1 flex-1 rounded-t-sm', value === null ? 'h-px bg-line-soft' : index === metric.weeks.length - 1 ? 'bg-gold-400' : 'bg-noir-800 ring-1 ring-inset ring-line')} />
      ))}
    </div>
  );
}

interface HeadlineProps {
  label: string;
  metric: WeeklyMetric;
  /** Said under the figure while there is nothing to compare it with. */
  waiting: string;
}

export function Headline({ label, metric, waiting }: HeadlineProps) {
  return (
    <section className="rounded-lg border border-line-soft bg-card p-4 sm:p-5">
      <h2 className="text-sm font-normal tracking-normal text-t3">{label}</h2>
      <p className="mt-1 flex flex-wrap items-baseline gap-3">
        <span className="font-display text-4xl font-bold tabular-nums text-t1">{metric.current === null ? '—' : count(metric.current)}</span>
        <VerdictChip verdict={metric.verdict} />
      </p>
      <p className="mt-1 text-xs text-t4">{metric.verdict === 'TOO_EARLY' ? waiting : `Habituellement ${usualText(metric)}`}</p>
      <WeekBars metric={metric} label={label} className="mt-3" />
    </section>
  );
}
