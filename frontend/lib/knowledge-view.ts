import { KnowledgeProfile, KnowledgeSkillGap } from './types';

export interface KnowledgeDeepDiveView {
  hero: {
    averageScore: number | null;
    totalAssessments: number;
    topSkillCount: number;
    occupationsSuggested: number;
  };
  skillCategories: Array<{ category: string; count: number }>;
  topSkills: string[];
  careerSuggestions: string[];
  skillGaps: KnowledgeSkillGap[];
  learningRecommendations: string[];
  latestAssessment?: KnowledgeProfile['latest_assessment'];
}

export function buildKnowledgeDeepDiveView(data: KnowledgeProfile): KnowledgeDeepDiveView {
  const categories = Object.entries(data.skill_categories ?? {}).map(([category, count]) => ({ category, count }));

  const occupationsSuggested = data.latest_assessment?.occupations_suggested ?? data.career_suggestions?.length ?? 0;

  return {
    hero: {
      averageScore: data.average_knowledge_score,
      totalAssessments: data.total_assessments,
      topSkillCount: data.top_skills?.length ?? 0,
      occupationsSuggested,
    },
    skillCategories: categories,
    topSkills: data.top_skills ?? [],
    careerSuggestions: data.career_suggestions ?? [],
    skillGaps: data.skill_gaps ?? [],
    learningRecommendations: data.learning_recommendations ?? [],
    latestAssessment: data.latest_assessment,
  };
}
