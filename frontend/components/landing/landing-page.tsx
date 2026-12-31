'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Brain, FileText, Video, Code, GraduationCap, TrendingUp, Camera, ArrowRight, CheckCircle2 } from 'lucide-react';

// Photos d'étudiants en ingénierie — Wikimedia Commons (licences CC), CDN thumb 960px
const PHOTO_HERO = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Estia_students.jpg/960px-Estia_students.jpg';
const PHOTO_TEAM = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Engineering_Fabrication_Laboratory_%28Student_Shop%29_%2811422903023%29.jpg/960px-Engineering_Fabrication_Laboratory_%28Student_Shop%29_%2811422903023%29.jpg';
const PHOTO_BENCH = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Student_Laboratory_Microprocessor_FME_CTU.jpg/960px-Student_Laboratory_Microprocessor_FME_CTU.jpg';
const PHOTO_LAB = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Engineering_Fabrication_Laboratory_%28Student_Shop%29_%2811422728555%29.jpg/960px-Engineering_Fabrication_Laboratory_%28Student_Shop%29_%2811422728555%29.jpg';
const PHOTO_CODING = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e0/Hackathon_Participant_from_ETH_Z%C3%BCrich_picture_number_2.jpg/960px-Hackathon_Participant_from_ETH_Z%C3%BCrich_picture_number_2.jpg';
const PHOTO_DESIGN = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/FMF_Studentai.jpg/960px-FMF_Studentai.jpg';

// Palette inspirée du template Whitepace : navy profond + accent jaune + bleu clair
const NAVY = '#043873';
const BLUE = '#4F9CF9';
const YELLOW = '#FFE492';
const LIGHT = '#EAF3FE';

const DOMAINS = [
  'Génie Électrique', 'Génie Mécanique', 'Qualité & Maintenance',
  'Logistique & Supply Chain', 'Génie Industriel', 'Informatique',
];

const STEPS = [
  { letter: 'K', name: 'Knowledge', icon: FileText, color: '#059669',
    desc: "Ton CV est analysé automatiquement : compétences extraites, formation détectée et filière prédite par le modèle." },
  { letter: 'A', name: 'Attitude', icon: Brain, color: '#7c3aed',
    desc: "20 questions psychométriques pour évaluer ta posture professionnelle — caméra ouverte pendant le test." },
  { letter: 'S', name: 'Skills', icon: Code, color: '#d97706',
    desc: "Un exercice pratique de 5 questions généré dans TON domaine — jamais deux fois le même exercice." },
  { letter: 'H', name: 'Habits', icon: Video, color: '#0284c7',
    desc: "Un entretien face caméra : le système analyse ton expression, ta réaction et ton attention." },
];

const PHOTO_CARDS = [
  { src: PHOTO_LAB, title: 'Une équipe projet réelle', desc: 'Le KASH évalue ce que les recruteurs regardent vraiment.' },
  { src: PHOTO_BENCH, title: 'Du concret, pas des QCM', desc: 'Exercices techniques générés dans ta filière.' },
  { src: PHOTO_CODING, title: 'Prêt pour l’entretien', desc: 'Expression, réaction et attention analysées.' },
];

function Btn({ href, children, light }: { href: string; children: React.ReactNode; light?: boolean }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition shadow-sm ${
        light ? 'bg-white text-slate-800 hover:bg-slate-100' : 'text-white hover:opacity-90'
      }`}
      style={light ? undefined : { backgroundColor: BLUE }}
    >
      {children} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

/** Formes abstraites du hero (cercles + lignes comme dans Whitepace) */
function NavyBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1200 640" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <pattern id="wp-dots" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#ffffff" opacity="0.18"/>
        </pattern>
      </defs>
      <rect x="700" y="0" width="500" height="640" fill="url(#wp-dots)"/>
      <circle cx="1050" cy="120" r="170" fill={BLUE} opacity="0.12"/>
      <circle cx="90" cy="560" r="140" fill={BLUE} opacity="0.10"/>
      <path d="M-20 500 C 240 420, 460 560, 720 470 S 1150 540, 1240 460" stroke={BLUE} strokeWidth="3" fill="none" opacity="0.25"/>
      <path d="M-40 545 C 220 465, 500 590, 780 510 S 1180 580, 1270 500" stroke={YELLOW} strokeWidth="2" fill="none" opacity="0.18"/>
    </svg>
  );
}

export function LandingPage() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('reveal-in'); io.unobserve(e.target); }
      }),
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <main className="landing pb-0">
      {/* ── HERO navy façon Whitepace ─────────────────────────── */}
      <section className="relative overflow-hidden" style={{ backgroundColor: NAVY }}>
        <NavyBackdrop />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-20 lg:grid-cols-2 lg:items-center">
          <div className="animate-fade-up">
            <h1 className="text-4xl font-extrabold leading-[1.15] text-white sm:text-5xl">
              Mesure ton profil{' '}
              <span className="relative inline-block">
                <span className="relative z-10">ingénieur K·A·S·H</span>
                <span className="absolute inset-x-0 bottom-1 h-3 -rotate-1" style={{ backgroundColor: YELLOW }} />
              </span>{' '}
              avant le marché du travail
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-blue-100">
              KASH évalue ton Knowledge, ton Attitude, tes Skills et tes Habits en quatre tests guidés,
              puis te donne un score global et des recommandations concrètes pour progresser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn href="/register">Créer mon compte</Btn>
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Se connecter
              </Link>
            </div>
            <ul className="mt-8 grid max-w-md gap-2.5 sm:grid-cols-2">
              {['Analyse automatique du CV', 'Exercice de ta filière', 'Tests sous caméra', 'Recommandations ciblées'].map((t) => (
                <li key={t} className="flex items-center gap-2 text-sm text-blue-100">
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: YELLOW }} /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="animate-fade-up delay-200">
            <div className="relative">
              <div className="absolute -inset-2 rotate-2 rounded-3xl" style={{ backgroundColor: YELLOW, opacity: 0.9 }} />
              <img
                src={PHOTO_HERO}
                alt="Étudiants ingénieurs travaillant au laboratoire"
                className="relative w-full rounded-2xl object-cover shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Zigzag : texte + photo ────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
          <div className="reveal order-2 lg:order-1">
            <div className="relative">
              <div className="absolute -inset-2 -rotate-2 rounded-3xl" style={{ backgroundColor: LIGHT }} />
              <img src={PHOTO_TEAM} alt="Étudiants en laboratoire d'ingénierie" className="relative w-full rounded-2xl border border-slate-200 object-cover shadow-lg" />
            </div>
          </div>
          <div className="reveal order-1 lg:order-2">
            <h2 className="text-3xl font-extrabold leading-tight" style={{ color: NAVY }}>
              Une plateforme pensée pour les{' '}
              <span className="relative inline-block">
                <span className="relative z-10">étudiants ingénieurs</span>
                <span className="absolute inset-x-0 bottom-0.5 h-3 -rotate-1" style={{ backgroundColor: YELLOW }} />
              </span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-slate-600">
              Toutes les filières sont couvertes. La plateforme détecte ton domaine depuis ton CV
              et adapte automatiquement l'exercice technique à ton profil.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {DOMAINS.map((d) => (
                <span key={d} className="rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-700" style={{ backgroundColor: LIGHT }}>{d}</span>
              ))}
            </div>
            <div className="mt-7">
              <Btn href="/register">Commencer maintenant</Btn>
            </div>
          </div>
        </div>
      </section>

      {/* ── Les 4 tests sur fond bleu clair ───────────────────── */}
      <section className="py-20" style={{ backgroundColor: LIGHT }}>
        <div className="mx-auto max-w-6xl px-4">
          <div className="reveal mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold" style={{ color: NAVY }}>
              Quatre tests, dans l'ordre{' '}
              <span className="relative inline-block">
                <span className="relative z-10">K → A → S → H</span>
                <span className="absolute inset-x-0 bottom-0.5 h-3" style={{ backgroundColor: YELLOW }} />
              </span>
            </h2>
            <p className="mt-4 text-sm text-slate-600">
              Un parcours guidé du CV jusqu'à l'entretien filmé — chaque étape alimente ton score global.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.letter} className="reveal lift rounded-xl border border-slate-200 bg-white p-6" style={{ transitionDelay: `${i * 80}ms` }}>
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg text-lg font-extrabold text-white" style={{ backgroundColor: s.color }}>
                    {s.letter}
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{s.name}</p>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Galerie photos ────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="reveal text-center">
            <h2 className="text-3xl font-extrabold" style={{ color: NAVY }}>
              Conçu pour la réalité du{' '}
              <span className="relative inline-block">
                <span className="relative z-10">terrain</span>
                <span className="absolute inset-x-0 bottom-0.5 h-3 -rotate-1" style={{ backgroundColor: YELLOW }} />
              </span>
            </h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PHOTO_CARDS.map((s, i) => (
              <figure key={s.title} className="reveal lift overflow-hidden rounded-xl border border-slate-200 bg-white" style={{ transitionDelay: `${i * 80}ms` }}>
                <img src={s.src} alt={s.title} className="aspect-[16/10] w-full object-cover transition duration-500 hover:scale-105" loading="lazy" />
                <figcaption className="border-t border-slate-100 p-4">
                  <p className="text-sm font-bold text-slate-900">{s.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{s.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="reveal mt-3 text-center text-[11px] text-slate-400">
            Photos : Wikimedia Commons — licences Creative Commons
          </p>
        </div>
      </section>

      {/* ── Progresser ────────────────────────────────────────── */}
      <section className="py-20" style={{ backgroundColor: NAVY }}>
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
          <div className="reveal">
            <h2 className="text-3xl font-extrabold leading-tight text-white">
              Un score clair, des{' '}
              <span className="relative inline-block">
                <span className="relative z-10">points d'amélioration</span>
                <span className="absolute inset-x-0 bottom-0.5 h-3 -rotate-1" style={{ backgroundColor: BLUE, opacity: 0.7 }} />
              </span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-blue-100">
              Le résultat KASH détaille ton score par domaine, identifie tes points faibles
              et te propose des recommandations personnalisées pour progresser avant tes entretiens.
            </p>
            <ul className="mt-6 space-y-3">
              {['Score K·A·S·H par domaine', 'Points faibles identifiés', 'Recommandations concrètes'].map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm text-blue-100">
                  <TrendingUp className="h-4 w-4 shrink-0" style={{ color: YELLOW }} /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Btn href="/register" light>Créer mon compte</Btn>
            </div>
          </div>
          <div className="reveal">
            <div className="relative">
              <div className="absolute -inset-2 rotate-1 rounded-3xl" style={{ backgroundColor: BLUE, opacity: 0.5 }} />
              <img src={PHOTO_DESIGN} alt="Étudiante en bureau d'études" className="relative w-full rounded-2xl object-cover shadow-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA final ─────────────────────────────────────────── */}
      <section className="bg-white py-20">
        <div className="reveal mx-auto max-w-3xl px-4 text-center">
          <GraduationCap className="mx-auto h-10 w-10" style={{ color: BLUE }} />
          <h2 className="mt-4 text-3xl font-extrabold" style={{ color: NAVY }}>
            Prêt à connaître ton vrai niveau ?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600">
            ENSA, ENSAM, EMI, ENSIAS, FST, EST, ENSEM, INPT et plus : crée ton compte,
            dépose ton CV et lance ton évaluation KASH en quelques minutes.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Btn href="/register">Commencer mon évaluation</Btn>
            <Link
              href="/login"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              J'ai déjà un compte
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
