import Link from 'next/link';

import { AttitudeIcon, HabitsIcon, KnowledgeIcon, SkillsIcon } from '@/components/ui/icons';
import { KashFigure } from '@/components/ui/kash-figure';

const STEPS = [
  { icon: KnowledgeIcon, tile: 'bg-knowledge-tint text-knowledge', title: 'Knowledge', text: 'Tes connaissances, à partir de ton CV en PDF, DOCX ou TXT.' },
  { icon: AttitudeIcon, tile: 'bg-abilities-tint text-abilities', title: 'Attitude', text: 'Ta façon d’être, en 20 affirmations à noter de 1 à 5.' },
  { icon: SkillsIcon, tile: 'bg-skills-tint text-skills', title: 'Skills', text: 'Ce que tu sais faire, sur un cas pratique de ta filière.' },
  { icon: HabitsIcon, tile: 'bg-habits-tint text-habits', title: 'Habits', text: 'Tes habitudes, dans un entretien de 3 questions face à la caméra.' },
];

/** Premier écran sans résultats : une promesse, une action, ce qu'il faut préparer. */
export function StartHero({ href }: { href: string }) {
  return (
    <main>
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] sm:text-5xl">Fais le point sur tes forces</h1>
            <p className="mt-5 max-w-md text-lg text-white/90">
              Un bilan en quatre étapes pour connaître tes points forts, les métiers qui te correspondent et ce qu’il te reste à
              travailler.
            </p>
            <Link href={href} className="btn-accent mt-8 w-full text-base sm:w-auto">
              Commencer mon bilan
            </Link>
          </div>
          <KashFigure className="mx-auto w-60 sm:w-72 md:w-full md:max-w-sm" />
        </div>
      </section>

      <section className="page" aria-labelledby="etapes">
        <h2 id="etapes" className="section-title">
          Ce qui t’attend
        </h2>
        <ol className="panel grid sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, tile, title, text }) => (
            <li key={title} className="flex gap-4 border-b border-line p-5 last:border-b-0 sm:p-6 lg:flex-col lg:border-b-0 lg:border-r lg:last:border-r-0">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tile}`}>
                <Icon />
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-ink-soft">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
