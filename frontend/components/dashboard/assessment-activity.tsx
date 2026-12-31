import Link from 'next/link';

import { formatDate, label } from '@/lib/labels';
import type { AssessmentActivity } from '@/lib/types';

export function AssessmentActivityTimeline({ items }: { items: AssessmentActivity[] }) {
  if (!items.length) return null;

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="section-title">Tes derniers bilans</h2>
      <ul className="mt-2">
        {items.map((item) => (
          <li key={item.id} className="row flex flex-wrap items-center gap-x-6 gap-y-1 first:border-t-0 last:pb-0">
            <div className="min-w-0 flex-1 basis-48">
              <Link href={`/intelligence/${item.id}`} className="link inline-flex min-h-[44px] items-center">
                {item.title}
              </Link>
              <p className="text-sm text-ink-faint">{formatDate(item.date)}</p>
            </div>
            {item.status === 'completed' ? (
              <p className="figure text-2xl">
                {Math.round(item.score)}
                <span className="ml-1 font-sans text-sm font-normal text-ink-faint">/ 100</span>
              </p>
            ) : (
              <span className="tag">{label(item.status)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
