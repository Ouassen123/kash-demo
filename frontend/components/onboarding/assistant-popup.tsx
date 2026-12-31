'use client';

import { useRef } from 'react';
import { HelpCircle, X } from 'lucide-react';

import { AttitudeIcon, InterviewIcon, KnowledgeIcon, SkillsIcon } from '@/components/ui/icons';

const TIPS = [
  { icon: AttitudeIcon, title: 'Attitude', text: 'Réponds spontanément : il n’y a pas de bonne réponse.' },
  { icon: KnowledgeIcon, title: 'Connaissances', text: 'Plus ton CV détaille tes expériences et formations, plus l’analyse est précise.' },
  { icon: InterviewIcon, title: 'Entretien', text: 'Mets-toi au calme, face à la lumière. Donne un exemple concret à chaque réponse.' },
  { icon: SkillsIcon, title: 'Compétences', text: 'Explique ton raisonnement, pas seulement le résultat.' },
];

/**
 * Aide du bilan. S'ouvre à la demande, uniquement pendant le parcours : l'ancienne fenêtre
 * s'imposait à la première visite, sur toutes les pages, avant même d'avoir vu l'app.
 */
export function AssistantPopup() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="btn-secondary shrink-0"
      >
        <HelpCircle size={18} aria-hidden /> Conseils
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="aide-titre"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="w-[calc(100%-2rem)] max-w-md rounded-xl p-0 text-ink backdrop:bg-ink/50"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="aide-titre" className="section-title">
              Réussir ton bilan
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Fermer"
              className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-sunken"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          <ul className="mt-2">
            {TIPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="row flex gap-4 first:border-t-0 last:pb-0">
                <Icon className="mt-0.5 shrink-0 text-brand" />
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-ink-soft">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
