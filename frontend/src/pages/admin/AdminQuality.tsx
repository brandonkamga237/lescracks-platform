import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { Panel } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';
import type { DataQuality } from '@/services/types';

const MEASURES = { NEW_MEMBERS: 'Nouveaux membres', ACTIVE_MEMBERS: 'Membres actifs' };

interface Signal { label: string; ok: boolean; detail: string }

/** One line per measurement: does it arrive, and if not what that hides. */
function signals(data: DataQuality): Signal[] {
  const since = data.visitsSince && new Date(`${data.visitsSince}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return [
    {
      label: 'Visites des membres',
      ok: data.daysWithVisits > 0,
      detail: since ? `Mesurées depuis le ${since} ; ${data.daysWithVisits} des 14 derniers jours en comptent.` : 'Aucune visite enregistrée pour le moment.',
    },
    {
      label: 'Lecture des articles',
      ok: data.audienceAvailable && (data.views ?? 0) > 0,
      detail: data.audienceAvailable
        ? `Sur 7 jours : ${data.views} lecteur(s) d’articles, ${data.completions} lecture(s) jusqu’au bout.`
        : 'La mesure d’audience ne répond pas.',
    },
    {
      label: 'Provenance des inscriptions',
      ok: data.signups > 0 && data.signupsWithSource === data.signups,
      detail: data.signups
        ? `Connue pour ${data.signupsWithSource} inscription(s) sur ${data.signups} en 90 jours.`
        : 'Aucune inscription en 90 jours.',
    },
  ];
}

/** Can the figures be trusted before deciding anything from them. */
export default function AdminQuality() {
  const quality = useApi((signal) => adminApi.dataQuality(signal), []);
  const data = quality.data;

  return (
    <AdminSection title="Qualité des données" description="Les mesures arrivent-elles, et les prévisions se sont-elles vérifiées ?">
      <AdminState loading={quality.loading} error={quality.error} empty={!data} emptyMessage="Indisponible." onRetry={quality.reload}>
        {data && (
          <div className="grid gap-4">
            <ul className="overflow-hidden rounded-lg border border-line-soft bg-card">
              {signals(data).map((signal) => (
                <li key={signal.label} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line-soft px-4 py-3 last:border-0">
                  <span className={`shrink-0 rounded border px-2 py-0.5 text-xs font-medium ${signal.ok ? 'border-gold-400/30 bg-gold-400/10 text-gold-ink' : 'border-line text-t3'}`}>
                    {signal.ok ? 'Arrive' : 'À vérifier'}
                  </span>
                  <span className="text-sm font-medium text-t1">{signal.label}</span>
                  <span className="basis-full text-xs text-t3 sm:basis-auto">{signal.detail}</span>
                </li>
              ))}
            </ul>
            <Panel title="Les prévisions à l’épreuve du passé" subtitle="Chaque semaine passée est prévue avec les seules semaines d’avant, puis comparée">
              <ul>
                {data.forecasts.map((series) => (
                  <li key={series.measure} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line-soft py-3 last:border-0">
                    <span className="text-sm font-medium text-t1">{MEASURES[series.measure]}</span>
                    {series.check ? (
                      <span className="text-sm text-t2">
                        La fourchette a contenu la réalité {series.check.inside} fois sur {series.check.weeks} ({percent(series.check.inside / series.check.weeks)}, pour 80 % annoncés).
                        {' '}Écart moyen : {series.check.miss.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}.
                      </span>
                    ) : (
                      <span className="text-sm text-t3">Il faut 11 semaines complètes pour juger ; {series.weeksKnown} connue(s).</span>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        )}
      </AdminState>
    </AdminSection>
  );
}
