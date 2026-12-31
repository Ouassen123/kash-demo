import { BarList, Empty, TagList } from '@/components/results/panels';
import { label } from '@/lib/labels';
import type { HabitsInterviewAnalysisResponse } from '@/lib/types';

const EMOTIONS: Record<string, string> = {
  happy: 'Joie',
  joy: 'Joie',
  neutral: 'Neutre',
  surprise: 'Surprise',
  fear: 'Appréhension',
  sad: 'Tristesse',
  angry: 'Agacement',
  disgust: 'Rejet',
};

const STYLES = { structured: 'Structurée', spontaneous: 'Spontanée', analytical: 'Analytique', narrative: 'Narrative' };
const LEVELS = { high: 'Élevée', medium: 'Moyenne', low: 'Faible' };
const STRESS = { low: 'Faible', moderate: 'Modéré', high: 'Élevé' };
const VERDICTS = { recommended: 'Favorable', borderline: 'À confirmer', not_recommended: 'À retravailler' };

export function HabitsResultsView({ analysis, showScore = true }: { analysis: HabitsInterviewAnalysisResponse; showScore?: boolean }) {
  const profile = analysis.behavioral_profile;
  const voice = analysis.voice_metrics;
  const attention = analysis.attention_summary;

  const totals = new Map<string, number>();
  (analysis.emotions_detected ?? []).forEach((item) => {
    const name = EMOTIONS[item.emotion.toLowerCase()] ?? label(item.emotion);
    totals.set(name, (totals.get(name) ?? 0) + Math.max(0, item.confidence));
  });
  const sum = Array.from(totals.values()).reduce((a, b) => a + b, 0) || 1;
  const emotions = Array.from(totals, ([name, value]) => ({ name, value: (value / sum) * 100 })).sort((a, b) => b.value - a.value);

  const facts = [
    { term: 'Communication', value: STYLES[profile.communication_style] ?? label(profile.communication_style) },
    { term: 'Motivation', value: LEVELS[profile.motivation_level] ?? label(profile.motivation_level) },
    { term: 'Signes de stress', value: STRESS[profile.stress_indicators] ?? label(profile.stress_indicators) },
    { term: 'Avis global', value: VERDICTS[profile.overall_recommendation] ?? label(profile.overall_recommendation) },
    ...(voice
      ? [
          { term: 'Aisance à l’oral', value: `${Math.round(voice.fluency_score)} / 100` },
          { term: 'Débit', value: `${Math.round(voice.speech_rate)} mots/min` },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <div>
        {showScore && (
          <p className="mb-6">
            <span className="label block">Score Habits</span>
            <span className="figure mt-1 inline-block text-5xl">{Math.round(analysis.composite_score)}</span>
            <span className="ml-2 text-ink-faint">/ 100</span>
          </p>
        )}
        <div>
          <BarList
            tone="habits"
            empty=""
            items={[
              { name: 'Clarté', value: analysis.clarity_score },
              { name: 'Pertinence', value: analysis.relevance_score },
              { name: 'Engagement', value: analysis.engagement_score },
              { name: 'Confiance', value: analysis.confidence_score },
            ]}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.term}>
            <dt className="label">{fact.term}</dt>
            <dd className="mt-0.5 font-semibold">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 font-semibold">Points forts</h3>
          <TagList items={analysis.strengths ?? []} empty="Aucun point fort relevé." />
        </div>
        <div>
          <h3 className="mb-3 font-semibold">À améliorer</h3>
          <TagList items={analysis.improvement_areas ?? []} empty="Rien de particulier." />
        </div>
      </div>

      <div className="border-t border-line pt-6">
        <h3 className="mb-3 font-semibold">Expressions repérées</h3>
        {emotions.length ? <BarList items={emotions} empty="" tone="habits" /> : <Empty>Aucune expression repérée.</Empty>}
      </div>

      {attention && (
        <div className={`rounded-lg p-4 ${attention.alerts?.length ? 'bg-warning-tint text-warning' : 'bg-positive-tint text-positive'}`}>
          <h3 className="font-semibold">{attention.alerts?.length ? 'Attention pendant l’entretien' : 'Attention soutenue pendant l’entretien'}</h3>
          <ul className="mt-1 text-sm">
            {attention.alerts?.map((alert) => <li key={alert}>{alert}</li>)}
            <li>
              {Math.round(attention.browser_attention_events)} changement(s) d’onglet, visage absent{' '}
              {Math.round(attention.face_missing_ratio * 100)} % du temps
              {attention.phone_suspected ? ', téléphone possiblement utilisé' : ''}.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
