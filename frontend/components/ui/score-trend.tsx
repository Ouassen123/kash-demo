/**
 * Évolution du score, en SVG pur : remplace recharts (environ 100 kB) pour deux courbes simples.
 */
export function ScoreTrend({ points }: { points: Array<{ date: string; overall: number }> }) {
  const data = [...points].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const day = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  if (data.length < 2) {
    return (
      <section className="panel p-5 sm:p-6">
        <h2 className="section-title">Évolution du score</h2>
        <p className="mt-3 text-ink-soft">Ta courbe apparaîtra ici à partir de ton deuxième bilan.</p>
      </section>
    );
  }

  const start = +new Date(data[0].date);
  const span = +new Date(data[data.length - 1].date) - start;
  // Position selon la date réelle, pas selon le rang.
  const x = (i: number) => (span ? ((+new Date(data[i].date) - start) / span) * 100 : (i / (data.length - 1)) * 100);
  const y = (v: number) => 100 - Math.max(0, Math.min(100, v));
  const last = data[data.length - 1];
  const delta = Math.round(last.overall - data[0].overall);
  const line = data.map((p, i) => `${x(i)},${y(p.overall)}`).join(' ');

  return (
    <section className="panel flex flex-col p-5 sm:p-6">
      <h2 className="section-title">
        {delta > 0 ? `${delta} points gagnés` : delta < 0 ? `${-delta} points perdus` : 'Score stable'} depuis le{' '}
        {day(data[0].date)}
      </h2>
      <div className="mt-6 flex min-h-[14rem] flex-1 gap-3">
        <div className="flex flex-col justify-between text-right text-sm tabular-nums text-ink-faint" aria-hidden="true">
          <span className="-mt-2">100</span>
          <span>50</span>
          <span className="-mb-2">0</span>
        </div>
        <div className="relative mr-3 flex-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            {[0, 50, 100].map((v) => (
              <line key={v} x1="0" x2="100" y1={v} y2={v} stroke="#DDE1E8" vectorEffect="non-scaling-stroke" />
            ))}
            <polygon points={`0,100 ${line} 100,100`} fill="#E8EDF9" />
            <polyline points={line} fill="none" stroke="#1E3A8A" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {data.map((p, i) => (
            <span
              key={p.date}
              title={`${day(p.date)} : ${Math.round(p.overall)}`}
              className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand"
              style={{ left: `${x(i)}%`, top: `${y(p.overall)}%` }}
            />
          ))}
          <span
            className="absolute -translate-x-full -translate-y-[150%] text-sm font-semibold text-brand"
            style={{ left: '100%', top: `${y(last.overall)}%` }}
            aria-hidden="true"
          >
            {Math.round(last.overall)}
          </span>
        </div>
      </div>
      <div className="ml-9 mr-3 mt-4 flex justify-between text-sm text-ink-faint" aria-hidden="true">
        <span>{day(data[0].date)}</span>
        <span>{day(last.date)}</span>
      </div>
      <ul className="sr-only">
        {data.map((p) => (
          <li key={p.date}>
            {day(p.date)} : {Math.round(p.overall)} sur 100
          </li>
        ))}
      </ul>
    </section>
  );
}
