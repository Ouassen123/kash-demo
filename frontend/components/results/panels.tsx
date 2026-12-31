import type { ReactNode } from 'react';

import { Meter, type MeterTone } from '@/components/ui/meter';
import type { CareerInsightCard } from '@/lib/intelligence-view';
import { label } from '@/lib/labels';
import type { FeatureImportanceItem } from '@/lib/types';

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-ink-soft">{children}</p>;
}

export interface BarItem {
  name: string;
  value: number;
  note?: string;
  unit?: string;
}

/** Liste de barres horizontales : une valeur par ligne, toujours écrite en clair. */
export function BarList({ items, tone, empty }: { items: BarItem[]; tone?: MeterTone; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.name}>
          <div className="mb-1.5 flex items-baseline justify-between gap-4">
            <span className="min-w-0">
              {item.name}
              {item.note && <span className="ml-2 text-sm text-ink-faint">{item.note}</span>}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {Math.round(item.value)}
              {item.unit ?? ' %'}
            </span>
          </div>
          <Meter value={item.value} label={item.name} tone={tone} />
        </li>
      ))}
    </ul>
  );
}

export function TagList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="tag">
          {label(item)}
        </li>
      ))}
    </ul>
  );
}

export function TextList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ul>
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function StrengthsPanel({ strengths, improvements }: { strengths: string[]; improvements: string[] }) {
  return (
    <section className="panel grid md:grid-cols-2">
      <div className="p-5 sm:p-6">
        <h2 className="section-title">Tes points forts</h2>
        <div className="mt-4">
          <TextList items={strengths} empty="Pas encore de point fort identifié." />
        </div>
      </div>
      <div className="border-t border-line p-5 sm:p-6 md:border-l md:border-t-0">
        <h2 className="section-title">Ce que tu peux améliorer</h2>
        <div className="mt-4">
          <TextList items={improvements} empty="Rien de particulier pour l’instant." />
        </div>
      </div>
    </section>
  );
}

export function CareerPanel({ items }: { items: CareerInsightCard[] }) {
  return (
    <Panel title="Les métiers qui te correspondent">
      {items.length === 0 && <Empty>Tes pistes de métiers apparaîtront après un bilan complet.</Empty>}
      <ul>
        {items.map((item) => (
          <li key={item.career_path} className="border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-semibold">{label(item.career_path)}</h3>
              <p className="shrink-0 text-sm text-ink-faint">
                <span className="figure mr-1 text-2xl text-positive">{Math.round(item.match_score)}</span>/ 100
              </p>
            </div>
            {item.key_factors.length > 0 && <p className="mt-1 text-ink-soft">{item.key_factors.join(', ')}.</p>}
            {item.skill_gaps.length > 0 && (
              <p className="mt-2 text-sm">
                <span className="text-ink-faint">À acquérir :</span> {item.skill_gaps.map(label).join(', ')}
              </p>
            )}
            {!!item.development_needs?.length && (
              <p className="mt-1 text-sm">
                <span className="text-ink-faint">Prochaine étape :</span> {item.development_needs.join(', ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function InfluencePanel({ items }: { items: FeatureImportanceItem[] }) {
  const sorted = [...items].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value)).slice(0, 6);
  return (
    <Panel title="Ce qui a pesé dans ton score">
      {sorted.length === 0 && <Empty>Le détail du calcul n’est pas disponible pour ce bilan.</Empty>}
      <ul className="space-y-5">
        {sorted.map((item) => {
          const negative = item.direction === 'negative';
          const share = Math.min(100, Math.abs(item.contribution_percentage));
          return (
            <li key={item.feature_name}>
              <div className="mb-1.5 flex items-baseline justify-between gap-4">
                <span className="font-medium">{label(item.feature_name)}</span>
                <span className={`shrink-0 text-sm font-semibold ${negative ? 'text-danger' : 'text-positive'}`}>
                  {negative ? 'Fait baisser' : item.direction === 'neutral' ? 'Neutre' : 'Fait monter'}
                </span>
              </div>
              <Meter value={share} label={label(item.feature_name)} tone={negative ? 'danger' : 'positive'} />
              <p className="mt-1.5 text-sm text-ink-faint">{item.explanation}</p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
