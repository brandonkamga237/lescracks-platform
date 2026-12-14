import { Panel } from '@/components/admin/viz';
import type { Forecast, WeeklyMetric } from '@/services/types';

const METHOD: Record<Forecast['method'], string> = {
  LAST_WEEK: 'comme la semaine dernière',
  AVERAGE: 'moyenne des 4 dernières semaines',
  TREND: 'tendance amortie',
};

function Ahead({ label, week }: { label: string; week: Forecast['weeks'][number] }) {
  return (
    <p>
      <span className="block text-xs text-t4">{label}</span>
      <span className="font-mono text-lg font-semibold tabular-nums text-t1">{week.expected.toLocaleString('fr-FR')}</span>
      <span className="ml-2 text-xs text-t3">entre {week.low.toLocaleString('fr-FR')} et {week.high.toLocaleString('fr-FR')}</span>
    </p>
  );
}

/** What the next weeks should look like, each figure with its range and how far off its method has been. */
export default function ForecastPanel({ figures, className }: { figures: Array<[string, WeeklyMetric]>; className?: string }) {
  return (
    <Panel className={className} title="Prévisions" subtitle="La fourchette contient la semaine 8 fois sur 10">
      <ul className="divide-y divide-line-soft">
        {figures.map(([label, { forecast }]) => (
          <li key={label} className="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1.2fr)_repeat(2,minmax(0,1fr))]">
            <div className="min-w-0">
              <p className="text-sm font-medium text-t1">{label}</p>
              <p className="text-xs text-t4">
                {forecast
                  ? `Méthode : ${METHOD[forecast.method]}, à ${forecast.error.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} près sur ${forecast.tested} semaines`
                  : 'Il faut sept semaines de mesure.'}
              </p>
            </div>
            {forecast && (
              <>
                <Ahead label="Semaine prochaine" week={forecast.weeks[0]} />
                <Ahead label="Dans 4 semaines" week={forecast.weeks[forecast.weeks.length - 1]} />
              </>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
