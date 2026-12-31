// Illustrations vectorielles de la landing page (SVG = texte, pas de binaire)

const NAVY = '#16324f';
const BLUE = '#1d4ed8';
const COLORS = { K: '#059669', A: '#7c3aed', S: '#d97706', H: '#0284c7' };

/** Visuel principal du hero : carte tableau de bord stylisée */
export function HeroIllustration() {
  return (
    <svg viewBox="0 0 520 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto" role="img" aria-label="Illustration du tableau de bord KASH">
      {/* Fond carte */}
      <rect x="20" y="30" width="480" height="340" rx="20" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2"/>
      {/* Barre d'en-tête */}
      <rect x="20" y="30" width="480" height="52" rx="20" fill={NAVY}/>
      <rect x="20" y="62" width="480" height="20" fill={NAVY}/>
      <circle cx="52" cy="56" r="8" fill="#ffffff" opacity="0.9"/>
      <rect x="70" y="50" width="70" height="12" rx="6" fill="#ffffff" opacity="0.85"/>
      <rect x="400" y="47" width="76" height="18" rx="9" fill={BLUE}/>
      {/* Titre */}
      <rect x="44" y="104" width="180" height="16" rx="8" fill={NAVY}/>
      <rect x="44" y="128" width="120" height="10" rx="5" fill="#94a3b8"/>
      {/* Cercle de score */}
      <g transform="translate(96, 210)">
        <circle r="52" stroke="#e2e8f0" strokeWidth="12" fill="none"/>
        <circle r="52" stroke={BLUE} strokeWidth="12" fill="none" strokeDasharray="326.7" strokeDashoffset="88" strokeLinecap="round" transform="rotate(-90)"/>
        <text textAnchor="middle" dy="-2" fontSize="26" fontWeight="800" fill={NAVY} fontFamily="system-ui">72</text>
        <text textAnchor="middle" dy="18" fontSize="10" fill="#64748b" fontFamily="system-ui">/100</text>
      </g>
      {/* Barres K A S H */}
      <g fontFamily="system-ui" fontSize="11" fontWeight="700">
        {(['K','A','S','H'] as const).map((k, i) => {
          const w = [180, 140, 210, 160][i];
          const c = Object.values(COLORS)[i];
          const y = 160 + i * 34;
          return (
            <g key={k}>
              <rect x="176" y={y - 12} width="18" height="18" rx="5" fill={c} opacity="0.15"/>
              <text x="185" y={y + 1} fill={c} textAnchor="middle">{k}</text>
              <rect x="204" y={y - 9} width="220" height="12" rx="6" fill="#eef2f7"/>
              <rect x="204" y={y - 9} width={w} height="12" rx="6" fill={c}/>
            </g>
          );
        })}
      </g>
      {/* Ligne de recommandation */}
      <rect x="44" y="310" width="432" height="40" rx="10" fill="#f0f6ff" stroke="#bfdbfe"/>
      <circle cx="66" cy="330" r="9" fill={BLUE}/>
      <rect x="84" y="324" width="200" height="12" rx="6" fill="#93c5fd"/>
      {/* Personnage minimaliste */}
      <g transform="translate(442, 108)">
        <circle cx="0" cy="0" r="20" fill="#dbeafe" stroke={BLUE} strokeWidth="2"/>
        <path d="M-8 4 Q0 -4 8 4" stroke={BLUE} strokeWidth="2.4" fill="none" strokeLinecap="round"/>
        <circle cx="-6" cy="-5" r="2.4" fill={BLUE}/>
        <circle cx="6" cy="-5" r="2.4" fill={BLUE}/>
      </g>
      {/* Éléments décoratifs */}
      <circle cx="496" cy="368" r="14" fill="#dbeafe"/>
      <circle cx="10" cy="18" r="10" fill="#eef2ff"/>
    </svg>
  );
}

/** Carte 1 : parcours K→A→S→H */
export function JourneyIllustration() {
  return (
    <svg viewBox="0 0 400 230" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto" role="img" aria-label="Parcours KASH">
      <rect width="400" height="230" fill="#f8fafc"/>
      <line x1="70" y1="105" x2="330" y2="105" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="6 8"/>
      {(['K', 'A', 'S', 'H'] as const).map((k, i) => {
        const x = 70 + i * 87;
        const c = Object.values(COLORS)[i];
        return (
          <g key={k}>
            <circle cx={x} cy="105" r="34" fill="#ffffff" stroke={c} strokeWidth="3"/>
            <text x={x} y="113" textAnchor="middle" fontSize="24" fontWeight="800" fill={c} fontFamily="system-ui">{k}</text>
            {i < 3 && <path d={`M${x + 40} 105 l14 0 m-5 -5 l5 5 l-5 5`} stroke="#94a3b8" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(-7,0)"/>}
          </g>
        );
      })}
      <text x="70" y="160" textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="system-ui">CV</text>
      <text x="157" y="160" textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="system-ui">Psycho</text>
      <text x="244" y="160" textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="system-ui">Exercice</text>
      <text x="331" y="160" textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="system-ui">Entretien</text>
      <rect x="70" y="185" width="260" height="12" rx="6" fill="#e2e8f0"/>
      <rect x="70" y="185" width="196" height="12" rx="6" fill={BLUE}/>
    </svg>
  );
}

/** Carte 2 : exercice technique */
export function ExerciseIllustration() {
  return (
    <svg viewBox="0 0 400 230" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto" role="img" aria-label="Exercice technique">
      <rect width="400" height="230" fill="#f8fafc"/>
      {/* Fenêtre */}
      <rect x="40" y="26" width="320" height="182" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2"/>
      <rect x="40" y="26" width="320" height="34" rx="12" fill="#16324f"/>
      <rect x="40" y="48" width="320" height="12" fill="#16324f"/>
      <circle cx="58" cy="43" r="4.5" fill="#fca5a5"/>
      <circle cx="74" cy="43" r="4.5" fill="#fcd34d"/>
      <circle cx="90" cy="43" r="4.5" fill="#86efac"/>
      <rect x="230" y="36" width="110" height="14" rx="7" fill="#ffffff" opacity="0.25"/>
      {/* Énoncé */}
      <rect x="56" y="74" width="288" height="34" rx="8" fill="#fffbeb" stroke="#fde68a"/>
      <rect x="66" y="84" width="150" height="8" rx="4" fill="#d97706" opacity="0.7"/>
      <rect x="66" y="96" width="110" height="6" rx="3" fill="#fbbf24"/>
      {/* Questions Q1..Q3 */}
      {[0, 1, 2].map((i) => {
        const y = 120 + i * 28;
        return (
          <g key={i}>
            <rect x="56" y={y} width="16" height="16" rx="4" fill="#eff6ff" stroke="#bfdbfe"/>
            <rect x="80" y={y + 3} width={i === 0 ? 200 : i === 1 ? 160 : 180} height="9" rx="4.5" fill="#cbd5e1"/>
          </g>
        );
      })}
      {/* Badge variant */}
      <rect x="290" y="115" width="62" height="18" rx="9" fill="#dbeafe"/>
      <text x="321" y="128" textAnchor="middle" fontSize="9" fontWeight="700" fill={BLUE} fontFamily="system-ui">variant</text>
    </svg>
  );
}

/** Carte 3 : supervision caméra */
export function CameraIllustration() {
  return (
    <svg viewBox="0 0 400 230" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto" role="img" aria-label="Caméra de supervision">
      <rect width="400" height="230" fill="#f8fafc"/>
      {/* Cadre vidéo */}
      <rect x="70" y="22" width="260" height="164" rx="14" fill="#0f2440" stroke="#334155" strokeWidth="2"/>
      {/* Visage stylisé */}
      <ellipse cx="200" cy="105" rx="34" ry="42" fill="#fde68a"/>
      <path d="M166 88 Q200 60 234 88 L234 78 Q200 48 166 78 Z" fill={NAVY}/>
      <circle cx="188" cy="102" r="3.5" fill={NAVY}/>
      <circle cx="212" cy="102" r="3.5" fill={NAVY}/>
      <path d="M190 124 Q200 131 210 124" stroke={NAVY} strokeWidth="3" fill="none" strokeLinecap="round"/>
      {/* Coins de détection */}
      <g stroke="#34d399" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M150 68 v-14 h14"/>
        <path d="M250 54 h14 v14"/>
        <path d="M150 142 v14 h14"/>
        <path d="M250 156 h14 v-14"/>
      </g>
      {/* REC */}
      <circle cx="92" cy="42" r="5" fill="#ef4444"/>
      <rect x="102" y="36" width="36" height="12" rx="6" fill="#1e293b"/>
      <text x="120" y="45" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f87171" fontFamily="system-ui">REC</text>
      {/* Barres d'analyse */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={86 + i * 82} y="200" width="70" height="8" rx="4" fill="#e2e8f0"/>
          <rect x={86 + i * 82} y="200" width={[48, 58, 34][i]} height="8" rx="4" fill={['#34d399', '#38bdf8', '#a78bfa'][i]}/>
        </g>
      ))}
    </svg>
  );
}

/** Motif de fond pour le hero (points + courbes douces) */
export function HeroBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMaxYMid slice" viewBox="0 0 1200 600">
      <defs>
        <pattern id="kash-dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#cbd5e1"/>
        </pattern>
        <linearGradient id="kash-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0"/>
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.85"/>
        </linearGradient>
      </defs>
      {/* Grille de points sur la moitié droite */}
      <rect x="560" y="0" width="640" height="600" fill="url(#kash-dots)" opacity="0.55"/>
      <rect x="560" y="0" width="640" height="600" fill="url(#kash-fade)"/>
      {/* Grandes formes douces */}
      <circle cx="1050" cy="80" r="150" fill="#dbeafe" opacity="0.45"/>
      <circle cx="1120" cy="480" r="190" fill="#e0f2fe" opacity="0.4"/>
      <circle cx="640" cy="520" r="110" fill="#eef2ff" opacity="0.5"/>
      {/* Courbes décoratives */}
      <path d="M-40 560 C 200 470, 420 590, 700 500 S 1160 560, 1260 480" stroke="#bfdbfe" strokeWidth="3" fill="none" opacity="0.5"/>
      <path d="M-60 590 C 220 510, 480 610, 760 530 S 1180 590, 1280 520" stroke="#c7d2fe" strokeWidth="2" fill="none" opacity="0.4"/>
      {/* Croix discrètes */}
      {[[700,120],[820,90],[940,140],[760,70]].map(([x, y]) => (
        <g key={`${x}-${y}`} stroke="#93c5fd" strokeWidth="2.4" opacity="0.7">
          <line x1={x - 7} y1={y} x2={x + 7} y2={y}/>
          <line x1={x} y1={y - 7} x2={x} y2={y + 7}/>
        </g>
      ))}
    </svg>
  );
}
