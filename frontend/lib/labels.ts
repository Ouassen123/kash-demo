/** Libellés français des valeurs renvoyées par l'API. Une valeur inconnue reste lisible telle quelle. */
const LABELS: Record<string, string> = {
  explorer: 'Explorateur',
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Avancé',
  expert: 'Expert',
  completed: 'Terminé',
  in_progress: 'En cours',
  pending: 'En attente',
  queued: 'En attente',
  failed: 'Échec',
  expired: 'Expiré',
  high: 'Prioritaire',
  medium: 'Important',
  low: 'À surveiller',
  improving: 'En progression',
  declining: 'En baisse',
  stable: 'Stable',
  insufficient_data: 'Pas encore de tendance',
  programming: 'Programmation',
  data: 'Données',
  soft_skills: 'Savoir-être',
  memory: 'Mémoire',
  attention: 'Attention',
  processing_speed: 'Vitesse de traitement',
  executive_function: 'Fonctions exécutives',
  language: 'Langage',
  visual_spatial: 'Visuo-spatial',
  problem_solving: 'Résolution de problèmes',
  creativity: 'Créativité',
  analytical_reasoning: 'Raisonnement analytique',
  verbal_reasoning: 'Raisonnement verbal',
  knowledge: 'Knowledge',
  abilities: 'Attitude',
  attitude: 'Attitude',
  skills: 'Skills',
  habits: 'Habits',
  experience: 'Expérience',
  intelligence: 'Bilan global',
  technology: 'Technologie',
  quality: 'Qualité',
  logistics: 'Logistique',
  management: 'Management',
  electrical: 'Électrique',
  mechanical: 'Mécanique',
  software: 'Logiciel',
  quality_engineer: 'Ingénieur qualité',
  easy: 'Facile',
  hard: 'Difficile',
  data_analyst: 'Data analyst',
  software_engineer: 'Développement logiciel',
  excellent: 'Excellent travail.',
  good: 'Bon travail.',
  borderline: 'Tu y es presque.',
  needs_improvement: 'À approfondir.',
  cv_analysis: 'Analyse du CV',
  attitude_questionnaire: 'Questionnaire Attitude',
  practical_case: 'Cas pratique',
  habits_interview_assessment: 'Entretien filmé',
  habits_clarity: 'Clarté à l’entretien',
  habits_relevance: 'Pertinence à l’entretien',
  habits_confidence: 'Assurance à l’entretien',
  habits_engagement: 'Engagement à l’entretien',
};

export function label(value?: string | null): string {
  if (!value) return '—';
  const known = LABELS[value.toLowerCase().replace(/ /g, '_')];
  if (known) return known;
  const text = value.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDate(value?: string | null, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : { year: 'numeric' }),
  });
}

export const priorityTone: Record<string, string> = {
  high: 'bg-danger-tint text-danger',
  medium: 'bg-warning-tint text-warning',
  low: 'bg-sunken text-ink-soft',
};
