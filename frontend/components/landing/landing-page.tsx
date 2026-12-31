'use client';

import Link from 'next/link';
import { Brain, FileText, Video, Code, GraduationCap, TrendingUp, Building2, Camera } from 'lucide-react';
import { journeyScreenshot, exerciseScreenshot, cameraScreenshot } from '@/lib/screenshot-images';

const DOMAINS = [
  'Génie Électrique', 'Génie Mécanique', 'Qualité & Maintenance',
  'Logistique & Supply Chain', 'Génie Industriel', 'Informatique',
];

const STEPS = [
  {
    letter: 'K', name: 'Knowledge', icon: FileText, color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    desc: "Ton CV est analysé automatiquement : compétences, formation et filière détectée par le modèle de la plateforme.",
  },
  {
    letter: 'A', name: 'Attitude', icon: Brain, color: 'text-violet-600 bg-violet-50 border-violet-200',
    desc: "20 questions psychométriques pour évaluer ta posture professionnelle — caméra ouverte pendant le test.",
  },
  {
    letter: 'S', name: 'Skills', icon: Code, color: 'text-amber-600 bg-amber-50 border-amber-200',
    desc: "Un exercice pratique de 5 questions généré dans TON domaine — jamais deux fois le même.",
  },
  {
    letter: 'H', name: 'Habits', icon: Video, color: 'text-sky-600 bg-sky-50 border-sky-200',
    desc: "Un entretien face caméra : le système analyse ton expression, ta réaction et ton attention.",
  },
];

const SCREENSHOTS = [
  { src: journeyScreenshot, title: 'Le parcours KASH guidé', desc: 'Quatre tests enchaînés : CV, psychométrie, exercice, entretien.' },
  { src: exerciseScreenshot, title: 'Exercice de ton domaine', desc: '5 questions techniques générées dans ta filière.' },
  { src: cameraScreenshot, title: 'Tests sous caméra', desc: 'Attitude et Skills passés caméra ouverte, visage détecté.' },
];

export function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20">
      {/* Hero */}
      <section className="relative mt-8 overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-800 via-blue-800 to-blue-700 px-8 py-14 text-white shadow-panel">
        <div className="relative z-10 max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.35em] text-blue-200">
            Plateforme d'évaluation des étudiants ingénieurs
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight">
            Mesure ton profil <span className="text-teal-300">K·A·S·H</span> avant le marché du travail
          </h1>
          <p className="mt-4 text-base text-blue-100">
            KASH évalue ton Knowledge, ton Attitude, tes Skills et tes Habits en 4 tests guidés,
            puis te donne un score global et des recommandations concrètes pour progresser.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-indigo-800 shadow-lg hover:bg-blue-50 transition"
            >
              Créer mon compte →
            </Link>
            <Link
              href="/login"
              className="rounded-xl border-2 border-white/60 px-7 py-3.5 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              J'ai déjà un compte — Se connecter
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-32 h-56 w-56 rounded-full bg-indigo-400/20 blur-2xl" />
      </section>

      {/* Pour qui */}
      <section className="mt-14 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <GraduationCap className="h-8 w-8 text-indigo-600" />
          <h3 className="mt-3 font-bold text-slate-900">Pour les étudiants ingénieurs</h3>
          <p className="mt-2 text-sm text-slate-600">
            Toutes les filières sont couvertes : la plateforme détecte ton domaine depuis ton CV
            et adapte l'exercice technique.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {DOMAINS.map((d) => (
              <span key={d} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">{d}</span>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <Camera className="h-8 w-8 text-indigo-600" />
          <h3 className="mt-3 font-bold text-slate-900">Une évaluation complète</h3>
          <p className="mt-2 text-sm text-slate-600">
            Pas seulement des QCM : analyse de CV, questionnaire psychométrique, exercice technique
            et entretien filmé avec détection du visage et de l'attention.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <TrendingUp className="h-8 w-8 text-indigo-600" />
          <h3 className="mt-3 font-bold text-slate-900">Progresser concrètement</h3>
          <p className="mt-2 text-sm text-slate-600">
            Ton résultat KASH identifie tes points faibles domaine par domaine et te propose
            des recommandations personnalisées.
          </p>
        </div>
      </section>

      {/* Comment ça marche */}
      <section className="mt-16">
        <p className="text-center text-[11px] uppercase tracking-[0.35em] text-slate-500">Comment ça marche</p>
        <h2 className="mt-2 text-center text-2xl font-bold text-slate-900">4 tests, dans l'ordre K → A → S → H</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.letter} className={`rounded-2xl border p-5 ${s.color}`}>
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-extrabold">{s.letter}</span>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-2 text-sm font-bold">{s.name}</p>
                <p className="mt-1.5 text-xs leading-relaxed opacity-80">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Captures */}
      <section className="mt-16">
        <p className="text-center text-[11px] uppercase tracking-[0.35em] text-slate-500">Aperçu de la plateforme</p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {SCREENSHOTS.map((s) => (
            <figure key={s.src} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <img src={s.src} alt={s.title} className="aspect-[16/10] w-full object-cover object-top" />
              <figcaption className="p-4">
                <p className="text-sm font-bold text-slate-900">{s.title}</p>
                <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Établissements */}
      <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <Building2 className="mx-auto h-8 w-8 text-indigo-600" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">Ouverte aux étudiants de tous les établissements</h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
          ENSA, ENSAM, EMI, ENSIAS, FST, EST, ENSEM, INPT et plus : crée ton compte, dépose ton CV
          et lance ton évaluation KASH en quelques minutes.
        </p>
        <Link
          href="/register"
          className="mt-6 inline-flex rounded-xl bg-indigo-700 px-8 py-3 text-sm font-bold text-white hover:bg-indigo-600 transition"
        >
          Commencer mon évaluation →
        </Link>
      </section>
    </main>
  );
}
