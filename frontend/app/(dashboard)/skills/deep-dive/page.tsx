'use client';

import { BarList, Panel, TextList } from '@/components/results/panels';
import { DeepDiveHeader, EmptyResults, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { fetchSkillsProfile } from '@/lib/api';
import { formatDate, label } from '@/lib/labels';
import { buildSkillsDeepDiveView } from '@/lib/skills-view';
import { useResource } from '@/lib/use-resource';

export default function SkillsDeepDivePage() {
  const { data, loading, retry } = useResource(fetchSkillsProfile);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;
  if (!data.total_assessments) {
    return (
      <main className="page">
        <EmptyResults
          title="Tes compétences ne sont pas encore évaluées"
          body="La dernière étape du bilan te propose un cas pratique adapté à ta filière. Tes résultats détaillés s’afficheront ici."
        />
      </main>
    );
  }

  const view = buildSkillsDeepDiveView(data);
  const total = view.proficiencyDistribution.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <main className="page">
      <DeepDiveHeader
        title="Compétences"
        intro="Ce que tu sais faire, mesuré sur tes projets et tes cas pratiques."
        score={view.hero.averageScore}
        scoreLabel="Score moyen"
        facts={[
          { label: 'Meilleur score', value: Math.round(view.hero.bestScore) },
          { label: 'Évaluations', value: view.hero.totalAssessments },
          { label: 'Compétences distinctes', value: view.hero.totalUniqueSkills },
          { label: 'Tendance', value: label(view.hero.improvementTrend) },
        ]}
      />

      {view.categories.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {view.categories.map((category) => (
            <Panel key={category.name} title={label(category.name)}>
              <BarList
                tone="skills"
                empty="Aucune compétence dans cette catégorie."
                items={category.skills.map((skill) => ({
                  name: skill.name,
                  value: skill.confidence * 100,
                  note: label(skill.proficiency_level),
                }))}
              />
            </Panel>
          ))}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Langages utilisés">
          <BarList
            items={view.languages.map((item) => ({ name: item.name, value: item.percentage }))}
            empty="Aucun code analysé pour l’instant."
          />
        </Panel>
        <Panel title="Niveau de maîtrise">
          <BarList
            items={view.proficiencyDistribution.map((item) => ({ name: label(item.level), value: (item.count / total) * 100 }))}
            empty="Pas encore de niveau mesuré."
          />
        </Panel>
        <Panel title="Complexité de tes projets">
          <BarList
            items={view.timeline.map((item) => ({
              name: item.project_name,
              note: formatDate(item.date),
              value: item.complexity,
              unit: ' / 100',
            }))}
            empty="Aucun projet analysé pour l’instant."
          />
        </Panel>
        <Panel title="Pour progresser">
          <TextList items={view.recommendations} empty="Aucun conseil pour l’instant." />
        </Panel>
      </div>

      {view.recentActivity.length > 0 && (
        <Panel title="Dernières évaluations">
          <ul>
            {view.recentActivity.map((item) => (
              <li key={item.assessment_id} className="row flex flex-wrap justify-between gap-x-6 gap-y-1 first:border-t-0 first:pt-0 last:pb-0">
                <span>
                  <span className="font-medium">{item.project_name}</span>
                  <span className="ml-3 text-sm text-ink-faint">
                    {[formatDate(item.completed_at), ...item.languages].join(', ')}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{Math.round(item.score)} / 100</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </main>
  );
}
