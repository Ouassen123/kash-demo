export interface KashFigureScores {
  knowledge: number;
  attitude: number;
  skills: number;
  habits: number;
}

const QUADRANTS = [
  // Sens de lecture K, A puis S, H : la même disposition que la grille des scores.
  { key: 'knowledge', label: 'Knowledge', start: 180, fill: '#34D399' },
  { key: 'attitude', label: 'Attitude', start: 270, fill: '#A78BFA' },
  { key: 'skills', label: 'Skills', start: 90, fill: '#F59E0B' },
  { key: 'habits', label: 'Habits', start: 0, fill: '#7CB2F5' },
] as const;

const R = 120;

function quarter(start: number, r: number, gap = 3) {
  const a = (start * Math.PI) / 180;
  const b = a + Math.PI / 2;
  // Décale chaque quart vers l'extérieur pour laisser un joint net entre les quatre.
  const ox = gap * (Math.cos(a) + Math.cos(b));
  const oy = gap * (Math.sin(a) + Math.sin(b));
  const p = (t: number) => `${(ox + r * Math.cos(t)).toFixed(2)} ${(oy + r * Math.sin(t)).toFixed(2)}`;
  return `M${ox.toFixed(2)} ${oy.toFixed(2)}L${p(a)}A${r} ${r} 0 0 1 ${p(b)}z`;
}

/**
 * Figure signature : un quart par dimension, dont la surface suit le score.
 * Conçue pour un fond bleu de marque. Les valeurs exactes doivent figurer en texte à côté.
 */
export function KashFigure({ scores, className }: { scores?: KashFigureScores; className?: string }) {
  const description = scores
    ? QUADRANTS.map((q) => `${q.label} ${Math.round(scores[q.key])} sur 100`).join(', ')
    : 'Les quatre dimensions du bilan : Knowledge, Attitude, Skills, Habits';
  const preview: KashFigureScores = { knowledge: 92, attitude: 74, skills: 60, habits: 42 };
  const values = scores ?? preview;

  return (
    <svg viewBox="-130 -130 260 260" role="img" aria-label={description} className={className}>
      {QUADRANTS.map((q) => (
        <path key={q.key} d={quarter(q.start, R)} fill="#FFFFFF" fillOpacity={0.1} />
      ))}
      {QUADRANTS.map((q) => {
        // Surface proportionnelle au score, donc rayon en racine carrée.
        const r = R * Math.sqrt(Math.max(0, Math.min(100, values[q.key])) / 100);
        return r > 0 ? <path key={q.key} d={quarter(q.start, r)} fill={q.fill} /> : null;
      })}
    </svg>
  );
}
