const tones = {
  brand: 'bg-brand',
  knowledge: 'bg-knowledge',
  abilities: 'bg-abilities',
  skills: 'bg-skills',
  habits: 'bg-habits',
  positive: 'bg-positive',
  danger: 'bg-danger',
} as const;

export type MeterTone = keyof typeof tones;

/** Barre de score. `label` est lu par les lecteurs d'écran ; la valeur doit aussi être visible à côté. */
export function Meter({ value, label, tone = 'brand' }: { value: number; label: string; tone?: MeterTone }) {
  const safe = Math.round(Math.max(0, Math.min(100, value || 0)));
  return (
    <div className="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safe}>
      <div className={`h-full rounded-full ${tones[tone]}`} style={{ width: `${safe}%` }} />
    </div>
  );
}
