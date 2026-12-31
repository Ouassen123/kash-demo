import type { SVGProps } from 'react';

/** Icônes KASH, dessinées sur une grille de 24 : trait de 1,75 et un aplat plein qui porte le sens. */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 24, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Attitude : une boussole, pour la façon de s'orienter. */
export const AttitudeIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" fill="currentColor" />
  </Base>
);

/** Connaissances : une page de CV. */
export const KnowledgeIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 3.5h8l4 4v13H6z" />
    <path d="M9 14h6M9 17h4" />
    <circle cx="10.5" cy="9.5" r="1.75" fill="currentColor" stroke="none" />
  </Base>
);

/** Entretien : une bulle et une voix. */
export const InterviewIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 5h16v11h-8l-4.5 4v-4H4z" />
    <path d="M9 9.5v2M12 8v5M15 9.5v2" strokeWidth={2.25} />
  </Base>
);

/** Compétences : des pièces qui s'assemblent. */
export const SkillsIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 13h7v7H4zM13 13h7v7h-7z" />
    <path d="M8.5 4h7v7h-7z" fill="currentColor" />
  </Base>
);

/** Expérience : des paliers. */
export const ExperienceIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 20v-5h5.5v-5H15V5h5v15z" />
    <path d="M15 10h5v10h-5z" fill="currentColor" stroke="none" />
  </Base>
);

/** Marque : les quatre dimensions autour d'un même centre. */
export function KashMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M13 1v12H1A12 12 0 0 1 13 1z" fill="#1E3A8A" />
      <path d="M15 5a8 8 0 0 1 8 8h-8z" fill="#F59E0B" />
      <path d="M13 23a8 8 0 0 1-8-8h8z" fill="#10B981" />
      <path d="M15 27V15h12a12 12 0 0 1-12 12z" fill="#1E3A8A" />
    </svg>
  );
}
