import { usualText } from '@/lib/weekly';
import { cn } from '@/lib/utils';
import type { WeeklyMetric } from '@/services/types';

const VERDICT: Record<WeeklyMetric['verdict'], { label: string; style: string }> = {
  ABOVE: { label: 'En hausse', style: 'text-success-ink' },
  BELOW: { label: 'En baisse', style: 'text-error-ink' },
  NORMAL: { label: 'Comme d’habitude', style: 'text-t3' },
  TOO_EARLY: { label: '', style: 'text-t4' },
};

/** Whether the week is ordinary, in plain words; nothing while it is too early to tell. */
export function Verdict({ metric }: { metric: WeeklyMetric }) {
  return <span className={cn('text-xs font-medium', VERDICT[metric.verdict].style)}>{VERDICT[metric.verdict].label}</span>;
}

/** One bar a week, the current one in amber; an unmeasured week is a mark on the baseline, not a zero. */
export function WeekBars({ metric, label, className }: { metric: WeeklyMetric; label: string; className?: string }) {
  const highest = Math.max(1, ...metric.weeks.map((value) => value ?? 0));
  const spoken = metric.weeks.map((value) => value ?? 'non mesuré').join(', ');
  return (
    <div role="img" aria-label={`${label}, semaine par semaine : ${spoken}`} className={cn('flex h-12 items-end gap-1', className)}>
      {metric.weeks.map((value, index) => (
        <span key={index} style={value === null ? undefined : { height: `${Math.max(4, (value / highest) * 100)}%` }}
          className={cn('min-w-1 flex-1 rounded-t-sm', value === null ? 'h-px bg-noir-700' : index === metric.weeks.length - 1 ? 'bg-gold-400' : 'bg-noir-700')} />
      ))}
    </div>
  );
}

export function Headline({ label, metric }: { label: string; metric: WeeklyMetric }) {
  return (
    <section className="rounded-lg border border-line-soft bg-card p-4 sm:p-5">
      <h3 className="text-sm font-normal tracking-normal text-t3">{label}</h3>
      <p className="mt-1 flex flex-wrap items-baseline gap-3">
        <span className="font-display text-3xl font-bold tabular-nums text-t1">{metric.current?.toLocaleString('fr-FR') ?? '—'}</span>
        <Verdict metric={metric} />
      </p>
      <p className="mt-1 text-xs text-t4">{metric.verdict === 'TOO_EARLY' ? 'Comparaison possible après quatre semaines.' : `D’habitude ${usualText(metric)}`}</p>
      <WeekBars metric={metric} label={label} className="mt-3" />
    </section>
  );
}
