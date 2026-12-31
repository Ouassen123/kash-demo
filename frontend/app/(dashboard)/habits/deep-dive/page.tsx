'use client';

import { HabitsResultsView } from '@/components/kash/HabitsResultsView';
import { Panel } from '@/components/results/panels';
import { DeepDiveHeader, EmptyResults, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { fetchHabitsProfile } from '@/lib/api';
import { formatDate } from '@/lib/labels';
import { useResource } from '@/lib/use-resource';

export default function HabitsDeepDivePage() {
  const { data, loading, retry } = useResource(fetchHabitsProfile);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;

  const latest = data.latest_assessment;
  if (!latest) {
    return (
      <main className="page">
        <EmptyResults
          title="Tes habitudes ne sont pas encore évaluées"
          body="La dernière étape du bilan est un entretien de 3 questions face à la caméra. Tes résultats détaillés s’afficheront ici."
        />
      </main>
    );
  }

  return (
    <main className="page">
      <DeepDiveHeader
        title="Habits"
        intro="Tes habitudes : ta façon de t’exprimer, de rester concentré et de t’engager pendant l’entretien."
        score={latest.composite_score}
        scoreLabel="Dernier score"
        facts={[
          { label: 'Entretiens passés', value: data.total_assessments },
          { label: 'Meilleur score', value: Math.round(Math.max(...data.history.map((item) => item.score))) },
          { label: 'Dernier entretien', value: formatDate(latest.created_at) },
        ]}
      />

      <Panel title="Détail du dernier entretien">
        <HabitsResultsView analysis={latest} showScore={false} />
      </Panel>

      {data.history.length > 1 && (
        <Panel title="Tes entretiens">
          <ul>
            {data.history.map((item) => (
              <li key={item.assessment_id} className="row flex justify-between gap-4 first:border-t-0 first:pt-0 last:pb-0">
                <span>{formatDate(item.created_at)}</span>
                <span className="font-semibold tabular-nums">{Math.round(item.score)} / 100</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </main>
  );
}
