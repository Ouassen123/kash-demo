'use client';

import Link from 'next/link';

import { BarList, CareerPanel, Empty, InfluencePanel, Panel, StrengthsPanel, TagList, TextList } from '@/components/results/panels';
import { DeepDiveHeader, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { fetchIntelligenceAssessment } from '@/lib/api';
import { stageTaglines } from '@/lib/dashboard';
import { formatDate, label } from '@/lib/labels';
import type { IntelligenceAssessmentDetail } from '@/lib/types';
import { useResource } from '@/lib/use-resource';

function SkillGapPanel({ analysis }: { analysis: IntelligenceAssessmentDetail['skill_gap_analysis'] }) {
  const primary = analysis?.[0];
  if (!primary) {
    return (
      <Panel title="Compétences à acquérir">
        <Empty>L’analyse des écarts n’est pas disponible pour ce bilan.</Empty>
      </Panel>
    );
  }

  const current = (primary.current_skills ?? {}) as Record<string, number>;
  const required = (primary.required_skills ?? {}) as Record<string, number>;
  const timeline = (primary.development_timeline ?? {}) as Record<string, string>;
  const gaps = (primary.priority_gaps ?? primary.skill_gaps ?? []) as string[];
  const names = Array.from(new Set([...Object.keys(required), ...Object.keys(current)]));

  return (
    <Panel title={primary.target_role ? `Pour viser : ${label(primary.target_role)}` : 'Compétences à acquérir'}>
      <TagList items={gaps.map((gap) => (timeline[gap] ? `${gap}, ${timeline[gap]}` : gap))} empty="Aucun écart prioritaire." />
      {names.length > 0 && (
        <div className="mt-6">
          <BarList
            empty=""
            items={names.map((name) => ({
              name,
              value: Number(current[name] ?? 0) * 100,
              note: required[name] !== undefined ? `attendu : ${Math.round(Number(required[name]) * 100)} %` : undefined,
            }))}
          />
        </div>
      )}
    </Panel>
  );
}

export default function AssessmentDetailPage({ params }: { params: { assessmentId: string } }) {
  const { assessmentId } = params;
  const { data, loading, retry } = useResource(() => fetchIntelligenceAssessment(assessmentId), assessmentId);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;

  const score = data.kash_score;
  const stage = score.career_stage ?? 'explorer';

  return (
    <main className="page">
      <Link href="/intelligence/insights" className="link inline-flex min-h-[44px] items-center self-start text-sm">
        Tous mes résultats
      </Link>
      <DeepDiveHeader
        title={data.assessment_name}
        intro={stageTaglines[stage] ?? stageTaglines.explorer}
        score={score.overall_score}
        scoreLabel="Score KASH"
        facts={[
          { label: 'Statut', value: label(data.status) },
          { label: 'Niveau', value: label(stage) },
          { label: 'Fiabilité', value: `${Math.round(score.confidence * 100)} %` },
          { label: 'Terminé le', value: formatDate(data.completed_at) },
          ...(data.career_goals?.length ? [{ label: 'Objectif', value: data.career_goals.map(label).join(', ') }] : []),
          ...(data.custom_weights
            ? [
                {
                  label: 'Pondération',
                  value: Object.entries(data.custom_weights)
                    .map(([key, value]) => `${label(key)} ${Math.round(value * 100)} %`)
                    .join(', '),
                },
              ]
            : []),
        ]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Scores par dimension">
          <BarList
            empty=""
            items={[
              { name: 'Knowledge', value: score.knowledge_score, unit: '' },
              { name: 'Attitude', value: score.abilities_score, unit: '' },
              { name: 'Skills', value: score.skills_score, unit: '' },
              ...(score.habits_score != null ? [{ name: 'Habits', value: score.habits_score, unit: '' }] : []),
            ]}
          />
        </Panel>
        <InfluencePanel items={data.feature_importance ?? []} />
      </div>

      <StrengthsPanel strengths={score.strengths ?? []} improvements={score.improvement_areas ?? []} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <CareerPanel items={data.career_explanations ?? []} />
        <SkillGapPanel analysis={data.skill_gap_analysis} />
      </div>

      <Panel title="Pour progresser">
        <TextList items={score.recommendations ?? []} empty="Aucun conseil pour ce bilan." />
      </Panel>

      {!!data.assessment_impacts?.length && (
        <Panel title="D’où vient ce score">
          <ul>
            {data.assessment_impacts.map((impact) => (
              <li
                key={`${impact.assessment_name}-${impact.assessment_type}`}
                className="row flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 first:border-t-0 first:pt-0 last:pb-0"
              >
                <span>
                  <span className="font-medium">{label(impact.assessment_name)}</span>
                  <span className="ml-3 text-sm text-ink-faint">{label(impact.assessment_type)}</span>
                </span>
                <span className="text-sm text-ink-soft">
                  <strong className="font-semibold text-ink">{impact.score_contribution.toFixed(1)} points</strong>, encore{' '}
                  {Math.round(impact.improvement_potential)} à gagner, {Math.round(impact.confidence_impact * 100)} % de la fiabilité
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </main>
  );
}
