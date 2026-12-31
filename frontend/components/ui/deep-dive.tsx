import Link from 'next/link';
import type { ReactNode } from 'react';

/** En-tête commun aux pages de détail : un titre, un score dominant, puis des faits secondaires. */
export function DeepDiveHeader({
  title,
  intro,
  score,
  scoreLabel,
  facts,
  aside,
}: {
  title: string;
  intro: string;
  score: number | null;
  scoreLabel: string;
  facts: Array<{ label: string; value: ReactNode }>;
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="max-w-xl">
          <h1 className="page-title">{title}</h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
        </div>
        {score !== null && (
          <p>
            <span className="label block">{scoreLabel}</span>
            <span className="figure mt-1 inline-block text-6xl">{Math.round(score)}</span>
            <span className="ml-2 text-ink-faint">/ 100</span>
          </p>
        )}
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-5">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt className="label">{fact.label}</dt>
            <dd className="mt-0.5 text-lg font-semibold text-ink">{fact.value}</dd>
          </div>
        ))}
        {aside}
      </dl>
    </header>
  );
}

/** Rien à montrer : on le dit et on donne la prochaine action, sans inventer de résultats. */
export function EmptyResults({ title, body, cta = 'Commencer le bilan' }: { title: string; body: string; cta?: string }) {
  return (
    <section className="panel flex flex-col items-start gap-5 p-6 sm:p-10">
      <div className="max-w-xl">
        <h1 className="page-title">{title}</h1>
        <p className="mt-3 text-ink-soft">{body}</p>
      </div>
      <Link href="/kash/start" className="btn-accent">
        {cta}
      </Link>
    </section>
  );
}

export function PageSkeleton() {
  return (
    <main className="page" aria-busy="true">
      <p className="sr-only" role="status">
        Chargement de tes résultats…
      </p>
      <div className="skeleton h-32" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton h-64" />
        <div className="skeleton h-64" />
      </div>
    </main>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="page">
      <section className="panel flex flex-col items-start gap-4 p-6 sm:p-10" role="alert">
        <h1 className="page-title">Tes résultats n’ont pas pu être chargés</h1>
        <p className="max-w-xl text-ink-soft">
          Vérifie ta connexion, puis réessaie. Si tu es resté longtemps sans utiliser KASH, reconnecte-toi.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onRetry} className="btn-primary">
            Réessayer
          </button>
          <Link href="/login" className="btn-secondary">
            Se reconnecter
          </Link>
        </div>
      </section>
    </main>
  );
}
