'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Brain, FileText, Video, Code, GraduationCap, TrendingUp, Building2, Camera, ArrowRight, CheckCircle2 } from 'lucide-react';
import { journeyScreenshot, exerciseScreenshot, cameraScreenshot } from '@/lib/screenshot-images';

const DOMAINS = [
  'Génie Électrique', 'Génie Mécanique', 'Qualité & Maintenance',
  'Logistique & Supply Chain', 'Génie Industriel', 'Informatique',
];

const STEPS = [
  {
    letter: 'K', name: 'Knowledge', icon: FileText, accent: 'text-emerald-700 bg-emerald-50',
    desc: "Ton CV est analysé automatiquement : compétences extraites, formation détectée et filière prédite par le modèle.",
  },
  {
    letter: 'A', name: 'Attitude', icon: Brain, accent: 'text-violet-700 bg-violet-50',
    desc: "20 questions psychométriques pour évaluer ta posture professionnelle — caméra ouverte pendant le test.",
  },
  {
    letter: 'S', name: 'Skills', icon: Code, accent: 'text-amber-700 bg-amber-50',
    desc: "Un exercice pratique de 5 questions généré dans TON domaine — jamais deux fois le même exercice.",
  },
  {
    letter: 'H', name: 'Habits', icon: Video, accent: 'text-sky-700 bg-sky-50',
    desc: "Un entretien face caméra : le système analyse ton expression, ta réaction et ton attention.",
  },
];

const SCREENSHOTS = [
  { src: journeyScreenshot, title: 'Le parcours KASH guidé', desc: 'Quatre tests enchaînés : CV, psychométrie, exercice, entretien.' },
  { src: exerciseScreenshot, title: 'Exercice de ton domaine', desc: '5 questions techniques générées dans ta filière.' },
  { src: cameraScreenshot, title: 'Tests sous caméra', desc: 'Attitude et Skills passés caméra ouverte, visage détecté.' },
];

const FEATURES = [
  {
    icon: GraduationCap,
    title: 'Pour les étudiants ingénieurs',
    desc: 'Toutes les filières sont couvertes : la plateforme détecte ton domaine depuis ton CV et adapte l’exercice technique.',
  },
  {
    icon: Camera,
    title: 'Une évaluation complète',
    desc: 'Pas seulement des QCM : analyse de CV, questionnaire psychométrique, exercice technique et entretien filmé avec détection du visage.',
  },
  {
    icon: TrendingUp,
    title: 'Progresser concrètement',
    desc: 'Ton résultat KASH identifie tes points faibles domaine par domaine et propose des recommandations personnalisées.',
  },
];

export function LandingPage() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('reveal-in');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <main className="pb-20">
      {/* Hero sobre */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div className="animate-fade-up">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-blue-700">
              Plateforme d'évaluation — Étudiants ingénieurs
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-[#16324f]">
              Mesure ton profil <span className="text-blue-700">K·A·S·H</span> avant d'entrer sur le marché du travail
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              KASH évalue ton Knowledge, ton Attitude, tes Skills et tes Habits en quatre tests guidés,
              puis te donne un score global et des recommandations concrètes pour progresser.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-600">
              {['Analyse automatique de ton CV', 'Exercice technique adapté à ta filière', 'Résultat détaillé et recommandations'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-600"
              >
                Créer mon compte <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Se connecter
              </Link>
            </div>
          </div>
          <div className="animate-fade-up delay-200">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_50px_-20px_rgba(15,23,42,0.25)]">
              <img src={journeyScreenshot} alt="Parcours KASH" className="w-full" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {/* Pour qui */}
        <section className="mt-14 grid gap-5 md:grid-cols-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className={`reveal lift rounded-xl border border-slate-200 bg-white p-6`} style={{ transitionDelay: `${i * 60}ms` }}>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                  <Icon className="h-5 w-5 text-blue-700" />
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                {i === 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {DOMAINS.map((d) => (
                      <span key={d} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{d}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Comment ça marche */}
        <section className="mt-16">
          <div className="reveal text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-500">Comment ça marche</p>
            <h2 className="mt-2 text-2xl font-bold text-[#16324f]">Quatre tests, dans l'ordre K → A → S → H</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.letter} className="reveal lift rounded-xl border border-slate-200 bg-white p-5" style={{ transitionDelay: `${i * 80}ms` }}>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg font-extrabold ${s.accent}`}>
                    {s.letter}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Captures */}
        <section className="mt-16">
          <div className="reveal text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-500">Aperçu de la plateforme</p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {SCREENSHOTS.map((s, i) => (
              <figure key={s.title} className="reveal lift overflow-hidden rounded-xl border border-slate-200 bg-white" style={{ transitionDelay: `${i * 80}ms` }}>
                <img src={s.src} alt={s.title} className="aspect-[16/10] w-full object-cover object-top" />
                <figcaption className="p-4">
                  <p className="text-sm font-bold text-slate-900">{s.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="reveal mt-16 rounded-2xl bg-[#16324f] px-8 py-10 text-center">
          <Building2 className="mx-auto h-8 w-8 text-blue-300" />
          <h2 className="mt-3 text-xl font-bold text-white">Ouverte aux étudiants de tous les établissements</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-blue-100">
            ENSA, ENSAM, EMI, ENSIAS, FST, EST, ENSEM, INPT et plus : crée ton compte, dépose ton CV
            et lance ton évaluation KASH en quelques minutes.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-8 py-3 text-sm font-semibold text-[#16324f] transition hover:bg-blue-50"
          >
            Commencer mon évaluation <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </main>
  );
}
