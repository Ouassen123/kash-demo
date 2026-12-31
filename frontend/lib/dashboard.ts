import {
  DashboardViewModel,
  DomainScore,
  IntelligenceProfile,
  IntelligenceAssessmentSummaryApi,
  SkillsProfile,
  Insight,
  RecommendationItem,
  AssessmentActivity,
} from './types';

const domainLabels: Record<string, string> = {
  knowledge: 'Knowledge',
  abilities: 'Attitude',
  skills: 'Skills',
  habits: 'Habits',
};

export const stageTaglines: Record<string, string> = {
  explorer: 'Tu découvres tes points forts et les pistes qui te correspondent.',
  beginner: 'Tes bases sont posées. Continue à expérimenter.',
  intermediate: 'Tes compétences se renforcent. Appuie-toi sur tes points forts.',
  advanced: 'Tu es prêt à prendre plus de responsabilités.',
  expert: 'Tu fais progresser ton domaine et les personnes autour de toi.',
};

const skeletonProfile: IntelligenceProfile = {
  user_id: 'placeholder-user',
  total_assessments: 0,
  current_kash_score: {
    overall: 0,
    knowledge: 0,
    abilities: 0,
    skills: 0,
    experience: 0,
  },
  kash_trend: [],
  career_insights: {},
  feature_importance_trends: {},
  recommendation_history: [],
  skill_development_progress: {},
  career_stage: 'explorer',
  confidence: 0.2,
};

function buildDomainScores(profile: IntelligenceProfile): DomainScore[] {
  const current = profile.current_kash_score ?? {
    overall: 0,
    knowledge: 0,
    abilities: 0,
    skills: 0,
    experience: 0,
  };

  const trendLookup = new Map<string, number>();
  const trendPairs = profile.kash_trend.slice(0, 6);
  if (trendPairs.length >= 2) {
    const latest = trendPairs[0];
    const previous = trendPairs[1];
    trendLookup.set('knowledge', latest.knowledge_score - previous.knowledge_score);
    trendLookup.set('abilities', latest.abilities_score - previous.abilities_score);
    trendLookup.set('skills', latest.skills_score - previous.skills_score);
    if (latest.habits_score != null && previous.habits_score != null) {
      trendLookup.set('habits', latest.habits_score - previous.habits_score);
    }
  }

  const confidence = profile.confidence ?? 0.5;

  return (['knowledge', 'abilities', 'skills', 'habits'] as const).map((key) => ({
    key,
    label: domainLabels[key],
    score: current[key] ?? null,
    confidence,
    trend: trendLookup.get(key) ?? 0,
  }));
}

function deriveInsights(profile: IntelligenceProfile): Insight[] {
  const insights: Insight[] = [];
  const careerInsights = profile.career_insights ?? {};

  Object.entries(careerInsights).forEach(([title, payload]) => {
    if (!payload) return;
    insights.push({
      title,
      description: typeof payload === 'string' ? payload : payload.summary ?? '',
      priority: payload.priority ?? 'medium',
      supportingData: payload,
    });
  });

  return insights.slice(0, 4);
}

function deriveRecommendations(profile: IntelligenceProfile, skills?: SkillsProfile | null): RecommendationItem[] {
  const items: RecommendationItem[] = [];

  profile.recommendation_history?.forEach((rec) => {
    if (!rec) return;
    const texts: string[] = Array.isArray(rec.recommendations)
      ? rec.recommendations
      : rec.recommendation
      ? [rec.recommendation]
      : [];
    texts.forEach((text: string) => {
      items.push({
        text,
        source: 'Bilan global',
        priority: (rec.priority ?? 'medium') as RecommendationItem['priority'],
      });
    });
  });

  skills?.recommendations?.forEach((rec) => {
    items.push({ text: rec, source: 'Skills', priority: 'medium' });
  });

  return items.slice(0, 5);
}

function buildAssessmentActivity(assessments: IntelligenceAssessmentSummaryApi[] = []): AssessmentActivity[] {
  return assessments.map((assessment) => ({
    id: assessment.assessment_id,
    module: 'intelligence',
    title: assessment.assessment_name,
    date: assessment.created_at,
    score: assessment.overall_score ?? 0,
    status: assessment.status as AssessmentActivity['status'],
  }));
}

function buildSkillsHighlight(skills?: SkillsProfile | null) {
  const languages = skills?.programming_languages ?? {};
  const totalLines = Object.values(languages).reduce((acc, val) => acc + val, 0) || 1;

  const languageList = Object.entries(languages)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([name, count]) => ({
      name,
      percentage: Math.round((count / totalLines) * 100),
    }));

  const topSkills = skills?.technical_skills?.top_skills ?? [];

  return {
    languages: languageList,
    topSkills,
  };
}

export function buildDashboardViewModel(data?: {
  intelligenceProfile?: IntelligenceProfile | null;
  intelligenceAssessments?: IntelligenceAssessmentSummaryApi[] | null;
  skillsProfile?: SkillsProfile | null;
}): DashboardViewModel {
  const profile = data?.intelligenceProfile ?? skeletonProfile;
  const assessments = data?.intelligenceAssessments ?? [];
  const skills = data?.skillsProfile ?? null;

  const domainScores = buildDomainScores(profile);
  const trendPoints = (profile.kash_trend ?? []).slice(0, 8).reverse().map((point) => ({
    date: point.date,
    overall: point.overall_score,
  }));

  const insights = deriveInsights(profile);
  const recommendations = deriveRecommendations(profile, skills);
  const assessmentActivity = buildAssessmentActivity(assessments);
  const lastUpdated = profile.last_assessment ?? assessmentActivity[0]?.date ?? new Date().toISOString();
  const stage = profile.career_stage ?? 'explorer';

  return {
    lastUpdated,
    overallScore: profile.current_kash_score?.overall ?? 0,
    confidence: profile.confidence ?? 0,
    careerStage: stage,
    stageTagline: stageTaglines[stage] ?? stageTaglines.explorer,
    domainScores,
    trendPoints,
    insights,
    recommendations,
    assessmentActivity,
    skillsHighlights: buildSkillsHighlight(skills),
  };
}
