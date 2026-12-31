'use client';

import Link from 'next/link';
import { useEffect, useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { fetchDashboardData } from '@/lib/api';
import { buildDashboardViewModel } from '@/lib/dashboard';
import type { DashboardViewModel } from '@/lib/types';
import { OverallScoreHero } from '@/components/dashboard/overall-score-hero';
import { DomainScoreCard } from '@/components/dashboard/domain-score-card';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { RecommendationsPanel } from '@/components/dashboard/recommendations-panel';
import { AssessmentActivityTimeline } from '@/components/dashboard/assessment-activity';
import { SkillsHighlightsPanel } from '@/components/dashboard/skills-highlights';
import { LandingPage } from '@/components/landing/landing-page';
import { useAuth } from '@/lib/auth-context';

const TrendChart = dynamic(
  () => import('@/components/dashboard/trend-chart'),
  { ssr: false, loading: () => <div className="glass-panel h-72 animate-pulse" /> }
);

function Skeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-panel p-5 animate-pulse">
          <div className="h-4 bg-white/10 rounded w-24 mb-4" />
          <div className="h-10 bg-white/10 rounded w-20" />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [viewModel, setViewModel] = useState<DashboardViewModel>(buildDashboardViewModel());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData()
      .then((data) => setViewModel(buildDashboardViewModel(data)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (authLoading) return null;
  if (!user) return <LandingPage />;

  if (loading) return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 lg:px-0">
      <Skeleton />
    </main>
  );

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 lg:px-0">
      <div className="relative flex items-center justify-between overflow-hidden rounded-2xl border border-indigo-400/30 bg-gradient-to-r from-indigo-500/20 via-violet-500/15 to-aurora/10 px-6 py-5 animate-fade-in">
        <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(ellipse at left, rgba(91,129,255,0.3), transparent 60%)' }} />
        <div className="relative z-10">
          <p className="text-xs uppercase tracking-[0.3em] text-indigo-300/80">KASH Assessment</p>
          <p className="text-xl font-bold text-white mt-1">Passer les 4 tests KASH</p>
          <div className="flex items-center gap-2 mt-2 text-sm text-white/70">
            <span className="badge badge-knowledge">Knowledge</span>
            <span className="text-white/30">→</span>
            <span className="badge badge-abilities">Attitude</span>
            <span className="text-white/30">→</span>
            <span className="badge badge-skills">Skills</span>
            <span className="text-white/30">→</span>
            <span className="badge badge-habits">Habits</span>
          </div>
        </div>
        <Link
          href="/kash/start"
          className="btn-gradient relative z-10"
        >
          Démarrer KASH
          <span aria-hidden>→</span>
        </Link>
      </div>

      <OverallScoreHero
        overallScore={viewModel.overallScore}
        confidence={viewModel.confidence}
        careerStage={viewModel.careerStage}
        stageTagline={viewModel.stageTagline}
        lastUpdated={viewModel.lastUpdated}
      />

      <section className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <TrendChart points={viewModel.trendPoints} />
        <div className="space-y-4">
          <Suspense fallback={<Skeleton />}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
              {viewModel.domainScores.map((domain) => (
                <DomainScoreCard key={domain.key} domain={domain} />
              ))}
            </div>
          </Suspense>
          <RecommendationsPanel items={viewModel.recommendations} />
        </div>

        <div className="glass-panel flex flex-col gap-4 p-6 text-white/80">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-mist/70">Intelligence Insights</p>
            <p className="text-2xl font-semibold mt-1 text-white">Explainability & path planning</p>
            <p className="text-sm text-white/70 mt-2 max-w-2xl">
              Explore KASH trendlines, SHAP feature importance, career alignment, and recommendation history with links to
              detailed assessments.
            </p>
          </div>
          <div>
            <Link
              href="/intelligence/insights"
              className="inline-flex items-center gap-2 rounded-full bg-white text-midnight px-6 py-2 text-sm font-semibold hover:bg-mist transition"
            >
              View Intelligence Insights
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <InsightsPanel insights={viewModel.insights} />
        <AssessmentActivityTimeline items={viewModel.assessmentActivity} />
      </section>

      <SkillsHighlightsPanel
        languages={viewModel.skillsHighlights.languages}
        topSkills={viewModel.skillsHighlights.topSkills}
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card card-abilities flex flex-col gap-4 p-6 text-white/80 animate-fade-in">
          <div>
            <span className="badge badge-abilities mb-3">Attitude</span>
            <p className="text-xl font-bold text-white mt-2">Pass all 4 tests</p>
            <p className="text-sm text-white/70 mt-2">
              Complete Attitude, CV Knowledge upload, webcam interview questions, and Skills code upload before reviewing
              your global result.
            </p>
          </div>
          <div className="mt-auto">
            <Link href="/kash/start" className="btn-ghost">
              Start KASH Journey
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        <div className="glass-card card-skills flex flex-col gap-4 p-6 text-white/80 animate-fade-in">
          <div>
            <span className="badge badge-skills mb-3">Skills</span>
            <p className="text-xl font-bold text-white mt-2">Explore technical intelligence</p>
            <p className="text-sm text-white/70 mt-2">
              Inspect language distribution, proficiency clusters, project timelines, and personalized recommendations in a
              dedicated workspace.
            </p>
          </div>
          <div className="mt-auto">
            <Link href="/skills/deep-dive" className="btn-ghost">
              View Skills Deep Dive
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        <div className="glass-card card-knowledge flex flex-col gap-4 p-6 text-white/80 animate-fade-in">
          <div>
            <span className="badge badge-knowledge mb-3">Knowledge</span>
            <p className="text-xl font-bold text-white mt-2">Understand CV + taxonomy signals</p>
            <p className="text-sm text-white/70 mt-2">
              Review normalized CV attributes, ESCO skill mappings, career suggestions, and learning plans grounded in
              occupation coverage.
            </p>
          </div>
          <div className="mt-auto">
            <Link href="/knowledge/deep-dive" className="btn-ghost">
              View Knowledge Deep Dive
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        <div className="glass-card card-habits flex flex-col gap-4 p-6 text-white/80 animate-fade-in">
          <div>
            <span className="badge badge-habits mb-3">Attitude</span>
            <p className="text-xl font-bold text-white mt-2">Drill into adaptive assessments</p>
            <p className="text-sm text-white/70 mt-2">
              Inspect cognitive domain performance, improvement trends, personalized recommendations, and recent quiz
              sessions.
            </p>
          </div>
          <div className="mt-auto">
            <Link href="/abilities/deep-dive" className="btn-ghost">
              View Attitude Deep Dive
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
