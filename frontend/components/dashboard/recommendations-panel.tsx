import { label, priorityTone } from '@/lib/labels';
import type { RecommendationItem } from '@/lib/types';

export function RecommendationsPanel({ items }: { items: RecommendationItem[] }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="section-title">À travailler ensuite</h2>
      {items.length ? (
        <ul className="mt-2">
          {items.map((item, index) => (
            <li key={`${item.text}-${index}`} className="row first:border-t-0 last:pb-0">
              <p className="font-medium">{item.text}</p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
                <span className={`rounded-md px-2 py-0.5 font-medium ${priorityTone[item.priority] ?? priorityTone.low}`}>
                  {label(item.priority)}
                </span>
                {item.source}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-ink-soft">Tes conseils personnalisés apparaîtront après ton prochain bilan.</p>
      )}
    </section>
  );
}
