'use client';

import { BarList, Empty, Panel, TagList, TextList } from '@/components/results/panels';
import { DeepDiveHeader, EmptyResults, LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { fetchKnowledgeProfile } from '@/lib/api';
import { buildKnowledgeDeepDiveView } from '@/lib/knowledge-view';
import { label, priorityTone } from '@/lib/labels';
import { useResource } from '@/lib/use-resource';

export default function KnowledgeDeepDivePage() {
  const { data, loading, retry } = useResource(fetchKnowledgeProfile);
  if (loading) return <PageSkeleton />;
  if (!data) return <LoadError onRetry={retry} />;
  if (!data.total_assessments) {
    return (
      <main className="page">
        <EmptyResults
          title="Ton CV n’a pas encore été analysé"
          body="Dépose-le pendant le bilan : tu verras ici les compétences qu’il met en avant, les métiers proches de ton profil et ce qu’il te manque pour les viser."
        />
      </main>
    );
  }

  const view = buildKnowledgeDeepDiveView(data);
  const total = view.skillCategories.reduce((sum, item) => sum + item.count, 0) || 1;
  const latest = view.latestAssessment;

  return (
    <main className="page">
      <DeepDiveHeader
        title="Knowledge"
        intro="Tes connaissances : ce que ton CV dit de toi, comparé aux compétences attendues dans les métiers."
        score={view.hero.averageScore}
        scoreLabel="Score moyen"
        facts={[
          { label: 'CV analysés', value: view.hero.totalAssessments },
          { label: 'Métiers proches', value: view.hero.occupationsSuggested },
          ...(latest
            ? [
                { label: 'Compétences repérées', value: latest.total_skills_found },
                { label: 'Expérience', value: `${latest.experience_years.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} an(s)` },
              ]
            : []),
        ]}
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Répartition de tes compétences">
          <BarList
            tone="knowledge"
            empty="Aucune catégorie repérée dans ton CV."
            items={view.skillCategories.map((item) => ({ name: label(item.category), value: (item.count / total) * 100 }))}
          />
        </Panel>
        <Panel title="Compétences principales">
          <TagList items={view.topSkills} empty="Aucune compétence repérée dans ton CV." />
        </Panel>
        <Panel title="Ce qu’il te manque pour chaque métier">
          {view.skillGaps.length === 0 && <Empty>Aucun écart repéré.</Empty>}
          <ul>
            {view.skillGaps.map((gap) => (
              <li key={gap.occupation} className="row first:border-t-0 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{label(gap.occupation)}</h3>
                  <span className={`rounded-md px-2 py-0.5 text-sm font-medium ${priorityTone[gap.priority] ?? priorityTone.low}`}>
                    {label(gap.priority)}
                  </span>
                </div>
                <p className="mt-1 text-ink-soft">
                  Tu couvres {Math.round(gap.skill_coverage * 100)} % des compétences attendues.
                </p>
                <p className="mt-1 text-sm">
                  <span className="text-ink-faint">À acquérir :</span> {gap.missing_skills.join(', ') || '—'}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Métiers proches de ton profil">
          <TextList items={view.careerSuggestions} empty="Aucun métier proposé pour l’instant." />
        </Panel>
      </div>

      <Panel title="Pour progresser">
        <TextList items={view.learningRecommendations} empty="Aucun conseil pour l’instant." />
      </Panel>
    </main>
  );
}
