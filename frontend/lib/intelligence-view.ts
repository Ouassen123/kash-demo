import {
  IntelligenceProfile,
  IntelligenceAssessmentSummaryApi,
  FeatureImportanceItem,
} from './types';

export interface CareerInsightCard {
  career_path: string;
  match_score: number;
  key_factors: string[];
  skill_gaps: string[];
  development_needs?: string[];
}

export interface RecommendationHistoryItem {
  text: string;
  priority: 'high' | 'medium' | 'low';
  date?: string;
}

export interface IntelligenceInsightsView {
  hero: {
    overallScore: number;
    confidence: number;
    careerStage: string;
    totalAssessments: number;
    lastUpdated: string;
  };
  trendPoints: Array<{ date: string; overall: number }>;
  featureImportance: FeatureImportanceItem[];
  strengths: string[];
  improvementAreas: string[];
  careerExplanations: CareerInsightCard[];
  recommendationHistory: RecommendationHistoryItem[];
  assessments: IntelligenceAssessmentSummaryApi[];
}

function buildFeatureImportance(profile: IntelligenceProfile): FeatureImportanceItem[] {
  const trends = profile.feature_importance_trends ?? {};
  const items = Object.entries(trends).map(([feature, data]: [string, any]) => {
    const currentImportance = data?.current_importance ?? 0;
    const direction = data?.trend_direction === 'decreasing' ? 'negative' : data?.trend_direction === 'stable' ? 'neutral' : 'positive';

    return {
      feature_name: feature.replace(/_/g, ' '),
      feature_value: currentImportance,
      shap_value: currentImportance,
      contribution_percentage: Math.round(currentImportance * 100),
      direction,
      explanation: data?.summary ?? 'Influence sur le score global.',
    } satisfies FeatureImportanceItem;
  });

  return items.sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value)).slice(0, 6);
}

function buildCareerInsights(profile: IntelligenceProfile): CareerInsightCard[] {
  const insights = profile.career_insights ?? {};
  const explanations = insights.career_explanations ?? [];

  if (!Array.isArray(explanations) || explanations.length === 0) {
    return [];
  }

  return explanations.map((item: any) => ({
    career_path: item.career_path ?? item.career ?? 'unknown',
    match_score: item.match_score ?? 0,
    key_factors: item.key_factors ?? [],
    skill_gaps: item.skill_gaps ?? [],
    development_needs: item.development_needs ?? [],
  }));
}

function buildRecommendationHistory(profile: IntelligenceProfile): RecommendationHistoryItem[] {
  const history = profile.recommendation_history ?? [];

  return history.map((entry: any) => ({
    text: entry.recommendation ?? entry.recommendations?.join(' ') ?? '',
    priority: (entry.priority ?? 'medium') as RecommendationHistoryItem['priority'],
    date: entry.created_at,
  }));
}

export function buildIntelligenceInsightsView(
  data: IntelligenceProfile,
  assessments: IntelligenceAssessmentSummaryApi[] = []
): IntelligenceInsightsView {
  return {
    hero: {
      overallScore: data.current_kash_score?.overall ?? 0,
      confidence: data.confidence ?? 0,
      careerStage: data.career_stage ?? 'explorer',
      totalAssessments: data.total_assessments ?? 0,
      lastUpdated: data.last_assessment ?? '',
    },
    trendPoints: (data.kash_trend ?? []).map((point) => ({ date: point.date, overall: point.overall_score })),
    featureImportance: buildFeatureImportance(data),
    strengths: data.career_insights?.strengths ?? [],
    improvementAreas: data.career_insights?.improvement_areas ?? [],
    careerExplanations: buildCareerInsights(data),
    recommendationHistory: buildRecommendationHistory(data).filter((item) => item.text),
    assessments,
  };
}
