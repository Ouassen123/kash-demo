'use client';

/**
 * Ciel animé façon hiver nuageux : couches de nuages en dérive
 * (parallaxe = effet 3D) + bruine légère. Pure CSS, aucune dépendance.
 */

type Cloud = {
  top: string;       // position verticale
  scale: number;     // taille relative (profondeur)
  duration: number;  // vitesse de dérive (s) — plus petit = plus proche
  delay: number;     // délai de départ (s, négatif = déjà en cours)
  opacity: number;
  blur: number;      // px — nuages lointains flous
  bob: number;       // amplitude du balancement vertical (px)
};

const CLOUDS: Cloud[] = [
  // Lointains — petits, flous, lents
  { top: '6%',  scale: 0.55, duration: 95, delay: -12, opacity: 0.55, blur: 3, bob: 6 },
  { top: '18%', scale: 0.45, duration: 110, delay: -55, opacity: 0.45, blur: 4, bob: 5 },
  { top: '38%', scale: 0.5,  duration: 100, delay: -80, opacity: 0.5,  blur: 3, bob: 7 },
  { top: '70%', scale: 0.42, duration: 120, delay: -30, opacity: 0.4,  blur: 4, bob: 5 },
  // Plan intermédiaire
  { top: '12%', scale: 0.85, duration: 65, delay: -40, opacity: 0.8, blur: 1.5, bob: 10 },
  { top: '48%', scale: 0.75, duration: 72, delay: -8,  opacity: 0.75, blur: 1.5, bob: 9 },
  { top: '78%', scale: 0.8,  duration: 68, delay: -60, opacity: 0.7, blur: 2, bob: 8 },
  // Premier plan — gros, nets, rapides
  { top: '26%', scale: 1.3, duration: 45, delay: -20, opacity: 0.95, blur: 0, bob: 14 },
  { top: '58%', scale: 1.5, duration: 40, delay: -33, opacity: 1, blur: 0, bob: 16 },
  { top: '85%', scale: 1.15, duration: 50, delay: -5, opacity: 0.9, blur: 0, bob: 12 },
];

const DROPS = 28;

export function CloudSky({ rain = true }: { rain?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="cloud-track"
          style={{
            top: c.top,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
          }}
        >
          <div
            className="cloud-bob"
            style={{
              animationDuration: `${5 + (i % 4)}s`,
              animationDelay: `${c.delay / 4}s`,
              // @ts-expect-error variable CSS custom
              '--bob': `${c.bob}px`,
            }}
          >
            <div
              className="cloud"
              style={{
                transform: `scale(${c.scale})`,
                opacity: c.opacity,
                filter: c.blur ? `blur(${c.blur}px)` : undefined,
              }}
            />
          </div>
        </div>
      ))}

      {rain && (
        <div className="rain">
          {Array.from({ length: DROPS }).map((_, i) => (
            <span
              key={i}
              className="rain-drop"
              style={{
                left: `${(i * 37) % 100}%`,
                animationDuration: `${0.9 + (i % 5) * 0.22}s`,
                animationDelay: `${-(i % 9) * 0.31}s`,
                opacity: 0.25 + (i % 4) * 0.08,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
