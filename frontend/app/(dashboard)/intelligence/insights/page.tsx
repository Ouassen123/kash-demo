'use client';

import { AssessmentActivityTimeline } from '@/components/dashboard/assessment-activity';
import { RecommendationsPanel } from '@/components/dashboard/recommendations-panel';
import { CareerPanel, InfluencePanel, StrengthsPanel } from '@/components/results/panels';
import { DeepDiveHeader, EmptyResults, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { ScoreTrend } from '@/components/ui/score-trend';
import { fetchIntelligenceAssessments, fetchIntelligenceProfile } from '@/lib/api';
import { stageTaglines } from '@/lib/dashboard';
import { buildIntelligenceInsightsView } from '@/lib/intelligence-view';
import { formatDate, label } from '@/lib/labels';
import type { AssessmentActivity } from '@/lib/types';
import { useResource } from '@/lib/use-resource';

const load = async () => {
  const [profile, assessments] = await Promise.all([fetchIntelligenceProfile(), fetchIntelligenceAssessments(5)]);
  return { profile, assessments };
};

export default function IntelligenceInsightsPage() {
  const { data, loading, retry } = useResource(load);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;
  if (!data.profile.total_assessments) {
    return (
      <main className="page">
        <EmptyResults
          title="Tes résultats arrivent après le bilan"
          body="Termine les quatre étapes pour obtenir ton score global, les métiers qui te correspondent et des conseils pour progresser."
        />
      </main>
    );
  }

  const view = buildIntelligenceInsightsView(data.profile, data.assessments);

  return (
    <main className="page">
      <DeepDiveHeader
        title="Résultats"
        intro={stageTaglines[view.hero.careerStage] ?? stageTaglines.explorer}
        score={view.hero.overallScore}
        scoreLabel="Score KASH"
        facts={[
          { label: 'Niveau', value: label(view.hero.careerStage) },
          { label: 'Fiabilité', value: `${Math.round(view.hero.confidence * 100)} %` },
          { label: 'Bilans', value: view.hero.totalAssessments },
          { label: 'Mis à jour', value: formatDate(view.hero.lastUpdated) },
        ]}
      />

      <StrengthsPanel strengths={view.strengths} improvements={view.improvementAreas} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CareerPanel items={view.careerExplanations} />
        <InfluencePanel items={view.featureImportance} />
        <ScoreTrend points={view.trendPoints} />
        <RecommendationsPanel
          items={view.recommendationHistory.map((item) => ({
            text: item.text,
            priority: item.priority,
            source: item.date ? formatDate(item.date) : '',
          }))}
        />
      </div>

      <AssessmentActivityTimeline
        items={view.assessments.map((item) => ({
          id: item.assessment_id,
          module: 'intelligence',
          title: item.assessment_name,
          date: item.created_at,
          score: item.overall_score ?? 0,
          status: item.status as AssessmentActivity['status'],
        }))}
      />
    </main>
  );
}
