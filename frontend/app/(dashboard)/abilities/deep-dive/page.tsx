'use client';

import { AttitudeAssessmentRunner } from '@/components/abilities/assessment-runner';
import { BarList, Panel, TextList } from '@/components/results/panels';
import { DeepDiveHeader, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { buildAttitudeDeepDiveView } from '@/lib/abilities-view';
import { fetchAttitudeProfile } from '@/lib/api';
import { formatDate, label } from '@/lib/labels';
import { useResource } from '@/lib/use-resource';

export default function AttitudeDeepDivePage() {
  const { data, loading, retry } = useResource(fetchAttitudeProfile);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;

  const view = buildAttitudeDeepDiveView(data);
  const done = view.hero.totalAssessments > 0;

  return (
    <main className="page">
      <DeepDiveHeader
        title="Attitude"
        intro="Comment tu raisonnes, tu mémorises et tu restes concentré. Entraîne-toi domaine par domaine."
        score={done ? view.hero.averageScore : null}
        scoreLabel="Score moyen"
        facts={
          done
            ? [
                { label: 'Meilleur score', value: Math.round(view.hero.bestScore) },
                { label: 'Tests passés', value: view.hero.totalAssessments },
                { label: 'Tendance', value: label(view.hero.improvementTrend) },
              ]
            : [{ label: 'Tests passés', value: 0 }]
        }
      />

      <AttitudeAssessmentRunner />

      {done && (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Panel title="Scores par domaine">
              <BarList
                tone="abilities"
                empty="Passe un test pour voir tes scores par domaine."
                items={view.domainScores.map((item) => ({ name: label(item.domain), value: item.score, unit: '' }))}
              />
            </Panel>
            <Panel title="Conseils">
              <TextList items={view.recommendations} empty="Passe un test pour recevoir des conseils." />
            </Panel>
          </div>
          {view.recentActivity.length > 0 && (
            <Panel title="Derniers tests">
              <ul>
                {view.recentActivity.map((item) => (
                  <li key={item.assessment_id} className="row flex justify-between gap-4 first:border-t-0 first:pt-0 last:pb-0">
                    <span>
                      <span className="font-medium">{label(item.domain)}</span>
                      <span className="ml-3 text-sm text-ink-faint">{formatDate(item.completed_at)}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{Math.round(item.score)} %</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </main>
  );
}
