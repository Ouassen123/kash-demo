'use client';

import Link from 'next/link';

import { AssessmentActivityTimeline } from '@/components/dashboard/assessment-activity';
import { RecommendationsPanel } from '@/components/dashboard/recommendations-panel';
import { StartHero } from '@/components/dashboard/start-hero';
import { LoadError, PageSkeleton } from '@/components/ui/deep-dive';
import { AttitudeIcon, HabitsIcon, KnowledgeIcon, SkillsIcon } from '@/components/ui/icons';
import { KashFigure } from '@/components/ui/kash-figure';
import { Meter } from '@/components/ui/meter';
import { ScoreTrend } from '@/components/ui/score-trend';
import { fetchDashboardData } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { buildDashboardViewModel } from '@/lib/dashboard';
import { formatDate, label } from '@/lib/labels';
import type { DomainScore } from '@/lib/types';
import { useResource } from '@/lib/use-resource';

const DOMAINS: Record<
  DomainScore['key'],
  { icon: typeof SkillsIcon; tone: 'knowledge' | 'abilities' | 'skills' | 'habits'; tile: string; href: string }
> = {
  knowledge: { icon: KnowledgeIcon, tone: 'knowledge', tile: 'bg-knowledge-tint text-knowledge', href: '/knowledge/deep-dive' },
  abilities: { icon: AttitudeIcon, tone: 'abilities', tile: 'bg-abilities-tint text-abilities', href: '/abilities/deep-dive' },
  skills: { icon: SkillsIcon, tone: 'skills', tile: 'bg-skills-tint text-skills', href: '/skills/deep-dive' },
  habits: { icon: HabitsIcon, tone: 'habits', tile: 'bg-habits-tint text-habits', href: '/habits/deep-dive' },
};

function trendText(trend: number) {
  if (Math.abs(trend) < 1) return 'Stable depuis le dernier bilan';
  return `${trend > 0 ? '+' : '−'}${Math.abs(Math.round(trend))} points depuis le dernier bilan`;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { data, loading, retry } = useResource(fetchDashboardData);

  if (loading || authLoading) return <PageSkeleton />;
  if (!user) return <StartHero href="/login" />;
  if (!data?.intelligenceProfile) return <LoadError onRetry={retry} />;

  const profile = data.intelligenceProfile;
  if (!profile.total_assessments || !profile.current_kash_score) return <StartHero href="/kash/start" />;

  const view = buildDashboardViewModel(data);
  const score = profile.current_kash_score;

  return (
    <main>
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:py-14">
          <div>
            <h1 className="font-display text-xl font-semibold">Ton score KASH</h1>
            <p className="mt-3 flex items-baseline gap-3">
              <span className="font-display text-8xl font-semibold leading-none tabular-nums">{Math.round(view.overallScore)}</span>
              <span className="text-lg text-white/80">sur 100</span>
            </p>
            <p className="mt-5 max-w-md text-lg">{view.stageTagline}</p>
            <p className="mt-2 text-sm text-white/80">
              Niveau {label(view.careerStage).toLowerCase()}, fiabilité {Math.round(view.confidence * 100)} %, mis à jour le{' '}
              {formatDate(view.lastUpdated)}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/intelligence/insights" className="btn-accent">
                Comprendre mon score
              </Link>
              <Link href="/kash/start" className="btn border border-white/60 text-white hover:bg-white/10">
                Refaire le bilan
              </Link>
            </div>
          </div>
          <KashFigure
            scores={{ knowledge: score.knowledge, attitude: score.abilities, skills: score.skills, habits: score.habits ?? 0 }}
            className="mx-auto w-56 sm:w-64 md:w-80"
          />
        </div>
      </section>

      <div className="page">
        <section className="panel" aria-labelledby="dimensions">
          <h2 id="dimensions" className="section-title px-5 pt-5 sm:px-6 sm:pt-6">
            Tes quatre dimensions
          </h2>
          <ul className="mt-3 grid md:grid-cols-2">
            {view.domainScores.map((domain) => {
              const { icon: Icon, tone, tile, href } = DOMAINS[domain.key];
              return (
                <li key={domain.key} className="flex gap-4 border-t border-line p-5 sm:p-6 md:odd:border-r">
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tile}`}>
                    <Icon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">{domain.label}</h3>
                      <span className="figure text-2xl">{domain.score === null ? '—' : Math.round(domain.score)}</span>
                    </div>
                    <div className="mt-2">
                      <Meter value={domain.score ?? 0} label={domain.label} tone={tone} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                      <span className="text-ink-faint">{domain.score === null ? 'Pas encore évalué' : trendText(domain.trend)}</span>
                      <Link href={href} className="link inline-flex min-h-[44px] items-center" aria-label={`Détail : ${domain.label}`}>
                        Voir le détail
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr] md:gap-8">
          <ScoreTrend points={view.trendPoints} />
          <RecommendationsPanel items={view.recommendations} />
        </div>

        <AssessmentActivityTimeline items={view.assessmentActivity} />
      </div>
    </main>
  );
}
