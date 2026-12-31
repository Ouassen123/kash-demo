import { AttitudeProfile } from './types';

export interface AttitudeDeepDiveView {
  hero: {
    averageScore: number;
    bestScore: number;
    totalAssessments: number;
    improvementTrend: string;
  };
  domainScores: Array<{ domain: string; score: number }>;
  recommendations: string[];
  recentActivity: AttitudeProfile['recent_activity'];
}

export type AbilitiesDeepDiveView = AttitudeDeepDiveView;
export type AttitudeDeepDiveViewModel = AttitudeDeepDiveView;

export function buildAttitudeDeepDiveView(data: AttitudeProfile): AttitudeDeepDiveView {
  const overall = data.overall_performance ?? {};

  const rawDomainScores = data.domain_scores ?? {};
  const domainScores = Object.entries(rawDomainScores).map(([domain, score]) => ({
    domain,
    // score may be a nested dict like {score: 20, correct: 1, ...} or a plain number
    score: typeof score === 'object' && score !== null ? (score as Record<string, number>).score ?? 0 : (score as number),
  }));

  return {
    hero: {
      averageScore: overall.average_score ?? 0,
      bestScore: overall.best_score ?? 0,
      totalAssessments: data.total_assessments ?? overall.total_assessments ?? 0,
      improvementTrend: overall.improvement_trend ?? 'insufficient_data',
    },
    domainScores,
    recommendations: data.recommendations ?? [],
    recentActivity: data.recent_activity ?? [],
  };
}

export { buildAttitudeDeepDiveView as buildAbilitiesDeepDiveView };
export { buildAttitudeDeepDiveView as buildAttitudeDeepDiveModel };
