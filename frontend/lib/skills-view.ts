import { SkillsProfile } from './types';

export interface SkillsDeepDiveView {
  hero: {
    averageScore: number;
    bestScore: number;
    improvementTrend: string;
    totalAssessments: number;
    totalUniqueSkills: number;
    languageDiversity: number;
  };
  languages: Array<{ name: string; percentage: number; count: number }>;
  proficiencyDistribution: Array<{ level: string; count: number }>;
  categories: Array<{ name: string; skills: Array<{ name: string; confidence: number; proficiency_level: string }> }>;
  timeline: Array<{ date: string; complexity: number; project_name: string }>;
  recommendations: string[];
  recentActivity: SkillsProfile['recent_activity'];
}

export function buildSkillsDeepDiveView(data: SkillsProfile): SkillsDeepDiveView {
  const performance = data.overall_performance ?? {};
  const technicalSkills = data.technical_skills ?? {};
  const languages = data.programming_languages ?? {};

  const totalLanguageLines = Object.values(languages).reduce((acc, value) => acc + value, 0) || 1;
  const languageList = Object.entries(languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / totalLanguageLines) * 100),
    }));

  const proficiencyDistribution = Object.entries(technicalSkills.proficiency_distribution ?? {}).map(([level, count]) => ({
    level,
    count: Number(count) || 0,
  }));

  const categories = Object.entries(technicalSkills.skills_by_category ?? {}).map(([name, skills]) => ({
    name,
    skills: skills.slice(0, 5),
  }));

  const timeline = (data.project_complexity_trend ?? []).slice(0, 6);

  return {
    hero: {
      averageScore: performance.average_score ?? 0,
      bestScore: performance.best_score ?? 0,
      improvementTrend: performance.improvement_trend ?? 'insufficient_data',
      totalAssessments: data.total_assessments ?? 0,
      totalUniqueSkills: technicalSkills.total_unique_skills ?? performance.skill_diversity ?? 0,
      languageDiversity: performance.language_diversity ?? languageList.length,
    },
    languages: languageList,
    proficiencyDistribution,
    categories,
    timeline,
    recommendations: data.recommendations ?? [],
    recentActivity: data.recent_activity ?? [],
  };
}
