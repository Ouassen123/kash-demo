"""Domain-adaptive practical challenges for Skills (S) assessment.

Each challenge is tailored to a specific domain detected from the CV analysis:
- programming: coding exercises (existing)
- electrical: circuit analysis, PLC logic
- mechanical: design problems, material selection
- quality: ISO compliance, root cause analysis
- logistics: supply chain optimization
- management: project planning, resource allocation

Non-programming challenges use a Q&A format with expected answers that are
scored using semantic similarity and keyword matching.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple, Any


@dataclass(frozen=True)
class PracticalTestCase:
    """A single test case for a practical challenge."""
    name: str
    question: str
    expected_answer: str
    keywords: List[str]
    min_score: float = 0.5


@dataclass(frozen=True)
class PracticalChallenge:
    """A domain-specific practical challenge."""
    id: str
    title: str
    domain: str
    statement: str
    difficulty: str
    estimated_time_minutes: int
    test_cases: List[PracticalTestCase]
    is_coding: bool
    coding_templates: Dict[str, str] = field(default_factory=dict)
    coding_tests: List[Any] = field(default_factory=list)
    supported_languages: List[str] = field(default_factory=list)


# ── Electrical challenges ──────────────────────────────────────

def _electrical_ohms_law_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="elec-ohms-law-v1",
        title="Loi d'Ohm et Analyse de Circuit",
        domain="electrical",
        difficulty="easy",
        estimated_time_minutes=10,
        is_coding=False,
        statement=(
            "Un circuit comprend une source de tension de 12V connectée à deux résistances "
            "en série : R1 = 4Ω et R2 = 8Ω.\n\n"
            "Questions:\n"
            "1. Quelle est la résistance équivalente du circuit ?\n"
            "2. Quelle est l'intensité du courant qui traverse le circuit ?\n"
            "3. Quelle est la tension aux bornes de R2 ?\n"
            "4. Quelle est la puissance dissipée par R1 ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="resistance_eq",
                question="Quelle est la résistance équivalente ?",
                expected_answer="La résistance équivalente est R1 + R2 = 4 + 8 = 12 ohms (Ω). En série, les résistances s'additionnent.",
                keywords=["12", "ohm", "série", "addition", "r1+r2"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="current",
                question="Quelle est l'intensité du courant ?",
                expected_answer="I = U / R = 12 / 12 = 1 ampère (A). Selon la loi d'Ohm, I = V/R.",
                keywords=["1", "ampère", "ampere", "u/r", "v/r", "loi", "ohm"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="voltage_r2",
                question="Quelle est la tension aux bornes de R2 ?",
                expected_answer="U_R2 = R2 × I = 8 × 1 = 8 volts (V). La tension aux bornes d'une résistance est U = R × I.",
                keywords=["8", "volt", "r*i", "r2*i", "r2×i"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="power_r1",
                question="Quelle est la puissance dissipée par R1 ?",
                expected_answer="P = R1 × I² = 4 × 1² = 4 watts (W). La puissance dissipée est P = R × I².",
                keywords=["4", "watt", "r*i²", "r1*i²", "puissance", "r*i*i"],
                min_score=0.4,
            ),
        ],
    )


def _electrical_plc_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="elec-plc-logic-v1",
        title="Logique PLC — Contrôle de Moteur",
        domain="electrical",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Un automate PLC contrôle un moteur avec les conditions suivantes:\n"
            "- Le moteur démarre quand le bouton START est pressé ET le capteur de sécurité est actif\n"
            "- Le moteur s'arrête quand le bouton STOP est pressé OU le capteur de température détecte une surchauffe\n"
            "- Un voyant vert s'allume quand le moteur tourne\n"
            "- Un voyant rouge s'allume en cas de surchauffe\n\n"
            "Questions:\n"
            "1. Écris l'équation booléenne pour la sortie MOTEUR\n"
            "2. Écris l'équation booléenne pour le voyant VERT\n"
            "3. Écris l'équation booléenne pour le voyant ROUGE\n"
            "4. Quel type de mémoire faut-il utiliser pour le bouton START ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="motor_eq",
                question="Équation booléenne pour MOTEUR",
                expected_answer="Moteur = (START · Safety) + (Moteur · ¬STOP · ¬Overheat). Utilise un latch/mémoire SR pour maintenir l'état.",
                keywords=["start", "safety", "stop", "overheat", "latch", "mémoire", "memory", "·", "and", "or"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="green_light",
                question="Équation booléenne pour voyant VERT",
                expected_answer="Vert = Moteur (le voyant vert s'allume quand le moteur tourne)",
                keywords=["moteur", "motor", "=", "vert"],
                min_score=0.5,
            ),
            PracticalTestCase(
                name="red_light",
                question="Équation booléenne pour voyant ROUGE",
                expected_answer="Rouge = Overheat (le voyant rouge s'allume en cas de surchauffe)",
                keywords=["overheat", "surchauffe", "rouge", "="],
                min_score=0.5,
            ),
            PracticalTestCase(
                name="memory_type",
                question="Type de mémoire pour START",
                expected_answer="Il faut utiliser un bistable (SR flip-flop ou Set-Reset) car le bouton START est impulsionnel et le moteur doit continuer à tourner après le relâchement.",
                keywords=["bistable", "sr", "set", "reset", "flip-flop", "latch", "mémoire", "maintien"],
                min_score=0.3,
            ),
        ],
    )


# ── Mechanical challenges ──────────────────────────────────────

def _mechanical_material_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="mech-material-selection-v1",
        title="Sélection de Matériau pour Structure",
        domain="mechanical",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Tu dois concevoir un arbre de transmission pour un système industriel.\n"
            "Le couple transmis est de 500 Nm, la vitesse de rotation est de 1500 tr/min.\n"
            "L'arbre doit résister à la fatigue et travailler à 80°C en continu.\n\n"
            "Questions:\n"
            "1. Quels matériaux pourrais-tu envisager pour cet arbre ?\n"
            "2. Quel critère de résistance est le plus important ici ?\n"
            "3. Comment vérifier la résistance à la fatigue ?\n"
            "4. Quel traitement thermique recommanderais-tu ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="materials",
                question="Quels matériaux envisager ?",
                expected_answer="Acier de traitement (42CrMo4, 30CrNiMo8), acier inoxydable pour corrosion. L'acier allié offre bonne résistance mécanique et fatigue.",
                keywords=["acier", "42crmo4", "30crnimo8", "alliage", "traitement", "inoxydable"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="criterion",
                question="Critère de résistance le plus important",
                expected_answer="La résistance à la fatigue (limite d'endurance) car l'arbre subit des charges cycliques. Le critère de Goodman ou Gerber peut être utilisé.",
                keywords=["fatigue", "endurance", "goodman", "gerber", "cyclique", "alternance"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="fatigue_check",
                question="Comment vérifier la résistance à la fatigue ?",
                expected_answer="Calculer la contrainte alternée (σa) et moyenne (σm), puis utiliser le diagramme de Goodman modifié: σa / σe + σm / σu ≤ 1/n, où σe est la limite d'endurance, σu la résistance ultime, n le coefficient de sécurité.",
                keywords=["goodman", "contrainte", "endurance", "sécurité", "alternée", "moyenne", "diagramme"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="heat_treatment",
                question="Traitement thermique recommandé",
                expected_answer="Trempe + revenu pour améliorer la résistance et la ténacité. Nitruration possible pour améliorer la résistance superficielle à la fatigue.",
                keywords=["trempe", "revenu", "nitruration", "ténacité", "surface", "durcissement"],
                min_score=0.3,
            ),
        ],
    )


# ── Quality challenges ─────────────────────────────────────────

def _quality_root_cause_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="qual-root-cause-v1",
        title="Analyse de Cause Racine (Ishikawa)",
        domain="quality",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Dans une usine de production, le taux de défauts sur une ligne d'assemblage "
            "est passé de 2% à 7% en deux semaines.\n\n"
            "Questions:\n"
            "1. Quelles sont les 5M de la méthode Ishikawa ?\n"
            "2. Comment procéder pour identifier la cause racine ?\n"
            "3. Quel outil statistique utiliser pour prioriser les causes ?\n"
            "4. Décris la démarche PDCA pour résoudre ce problème"
        ),
        test_cases=[
            PracticalTestCase(
                name="5m",
                question="Quelles sont les 5M ?",
                expected_answer="Méthodes, Matières, Machines, Main d'œuvre, Milieu. Parfois un 6e M est ajouté: Management.",
                keywords=["méthodes", "matières", "machines", "main", "milieu", "management"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="root_cause_method",
                question="Comment identifier la cause racine ?",
                expected_answer="Utiliser le diagramme Ishikawa (poisson) pour catégoriser les causes, puis les 5 Pourquoi (5 Whys) pour creuser jusqu'à la cause racine. Combiner avec un brainstorming d'équipe.",
                keywords=["ishikawa", "5 pourquoi", "5 whys", "brainstorming", "diagramme", "poisson"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="pareto",
                question="Outil statistique pour prioriser ?",
                expected_answer="Le diagramme de Pareto (80/20) permet de prioriser les causes: 80% des défauts proviennent de 20% des causes. On peut aussi utiliser une matrice de criticité.",
                keywords=["pareto", "80/20", "priorit", "criticité", "matrice"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="pdca",
                question="Démarche PDCA",
                expected_answer="Plan: analyser le problème et définir un plan d'action. Do: mettre en œuvre le plan. Check: vérifier les résultats et mesurer l'impact. Act: standardiser si efficace, sinon ajuster.",
                keywords=["plan", "do", "check", "act", "standardiser", "mesurer"],
                min_score=0.3,
            ),
        ],
    )


# ── Logistics challenges ───────────────────────────────────────

def _logistics_optimization_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="logi-supply-chain-v1",
        title="Optimisation de Chaîne Logistique",
        domain="logistics",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Une entreprise a 3 entrepôts (A, B, C) qui doivent livrer 4 clients (1, 2, 3, 4).\n"
            "Capacités: A=100, B=150, C=200 unités\n"
            "Demandes: 1=80, 2=120, 3=100, 4=150 unités\n"
            "Coûts de transport (dh/unité):\n"
            "  A→1:4, A→2:8, A→3:8, A→4:7\n"
            "  B→1:16, B→2:24, B→3:16, B→4:16\n"
            "  C→1:8, C→2:16, C→3:24, C→4:24\n\n"
            "Questions:\n"
            "1. Quelle méthode utiliser pour résoudre ce problème ?\n"
            "2. Quelle est la solution initiale avec la méthode du coin nord-ouest ?\n"
            "3. Comment optimiser la solution ?\n"
            "4. Quel est le coût total minimal approximatif ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="method",
                question="Quelle méthode utiliser ?",
                expected_answer="La méthode de transport (programmation linéaire). On peut utiliser la méthode du coin nord-ouest pour une solution initiale, puis la méthode stepping-stone ou MODI pour optimiser.",
                keywords=["transport", "linéaire", "coin", "nord-ouest", "stepping", "stone", "modi", "optimis"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="initial_solution",
                question="Solution initiale (coin nord-ouest) ?",
                expected_answer="A→1:80, A→2:20, B→2:100, B→3:50, C→3:50, C→4:150. On remplit en partant du coin supérieur gauche.",
                keywords=["80", "20", "100", "50", "150", "nord-ouest", "a→1"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="optimize",
                question="Comment optimiser ?",
                expected_answer="Utiliser la méthode MODI (Modified Distribution) ou stepping-stone: calculer les coûts marginaux pour les cases non occupées et identifier les améliorations possibles en effectuant un cycle.",
                keywords=["modi", "stepping", "stone", "marginal", "cycle", "coût", "amélioration"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="min_cost",
                question="Coût total minimal approximatif ?",
                expected_answer="Le coût optimal est d'environ 5920 dh. Solution: A→1:80 (320), A→2:20 (160), B→3:100 (1600), C→2:100 (1600), C→4:100 (2400) — total variable selon la solution exacte.",
                keywords=["5920", "320", "160", "1600", "2400", "coût", "total"],
                min_score=0.2,
            ),
        ],
    )


# ── Management challenges ──────────────────────────────────────

def _management_project_challenge() -> PracticalChallenge:
    return PracticalChallenge(
        id="mgmt-project-planning-v1",
        title="Planification de Projet — Diagramme de Gantt",
        domain="management",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Tu dois planifier un projet de développement d'un nouveau produit.\n"
            "Tâches:\n"
            "- A: Étude de marché (3 semaines)\n"
            "- B: Conception (4 semaines, dépend de A)\n"
            "- C: Prototypage (3 semaines, dépend de B)\n"
            "- D: Tests (2 semaines, dépend de C)\n"
            "- E: Marketing (2 semaines, dépend de A)\n"
            "- F: Lancement (1 semaine, dépend de D et E)\n\n"
            "Questions:\n"
            "1. Quelle est la durée totale du projet ?\n"
            "2. Quel est le chemin critique ?\n"
            "3. Quelles tâches ont une marge libre ?\n"
            "4. Comment réduire la durée du projet ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="total_duration",
                question="Durée totale du projet ?",
                expected_answer="La durée totale est de 13 semaines (A=3 + B=4 + C=3 + D=2 + F=1 = 13). Le chemin critique passe par A→B→C→D→F.",
                keywords=["13", "semaines", "chemin", "critique"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="critical_path",
                question="Chemin critique ?",
                expected_answer="Le chemin critique est A → B → C → D → F (3+4+3+2+1 = 13 semaines). C'est le plus long chemin, tout retard sur ces tâches retarde le projet.",
                keywords=["a", "b", "c", "d", "f", "critique", "13"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="free_slack",
                question="Tâches avec marge libre ?",
                expected_answer="La tâche E (Marketing) a une marge libre. E prend 2 semaines après A (semaine 3), donc E se termine à la semaine 5. Mais F démarre à la semaine 13 (après D), donc E a une marge de 8 semaines.",
                keywords=["e", "marketing", "marge", "libre", "8"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="reduce_duration",
                question="Comment réduire la durée ?",
                expected_answer="Fast-tracking: exécuter B et E en parallèle. Crashing: ajouter des ressources sur les tâches du chemin critique (B ou C). On peut aussi réduire la portée ou utiliser des méthodes agiles.",
                keywords=["fast", "tracking", "crashing", "parallèle", "ressources", "agile", "critique"],
                min_score=0.3,
            ),
        ],
    )


# ── Generated variants ─────────────────────────────────────────
# Parameterized exercises so a student never gets the same challenge twice
# when repeating the test in the same domain.

def _v_electrical(rng) -> PracticalChallenge:
    u = rng.choice([12, 24, 48, 110, 220])
    r1 = rng.choice([10, 20, 47, 100, 220, 330])
    r2 = rng.choice([15, 33, 68, 120, 270])
    parallel = rng.random() < 0.5
    if parallel:
        req = r1 * r2 / (r1 + r2)
        i_total = u / req
        p_total = u * i_total
        topology = "en parallèle"
        req_answer = f"R_eq = (R1 × R2) / (R1 + R2) = ({r1} × {r2}) / ({r1} + {r2}) ≈ {req:.1f} Ω"
        i_answer = f"I = U / R_eq = {u} / {req:.1f} ≈ {i_total:.2f} A"
        keywords_i = [f"{i_total:.2f}", "ampère", "courant", "i="]
    else:
        req = r1 + r2
        i_total = u / req
        p_total = u * i_total
        topology = "en série"
        req_answer = f"R_eq = R1 + R2 = {r1} + {r2} = {req:.0f} Ω"
        i_answer = f"I = U / R_eq = {u} / {req:.0f} = {i_total:.2f} A"
        keywords_i = [f"{i_total:.2f}", "ampère", "courant", "i="]
    uid = rng.randrange(10**6)
    return PracticalChallenge(
        id=f"elec-circuit-var-{uid}",
        title=f"Analyse de Circuit — variant {uid}",
        domain="electrical",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            f"Un circuit {topology} comprend une source de tension U = {u} V, "
            f"deux résistances R1 = {r1} Ω et R2 = {r2} Ω.\n\n"
            "Questions:\n"
            "1. Quelle est la résistance équivalente du circuit ?\n"
            "2. Quel est le courant total débité par la source ?\n"
            "3. Quelle loi de Kirchhoff utilises-tu et pourquoi ?\n"
            f"4. Quelle est la tension aux bornes de R1 ?\n"
            "5. Quelle est la puissance totale dissipée ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="resistance_eq",
                question="Résistance équivalente ?",
                expected_answer=req_answer,
                keywords=[f"{req:.0f}", f"{req:.1f}", "ohm", "r_eq", "résistance"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="current",
                question="Courant total ?",
                expected_answer=i_answer,
                keywords=keywords_i,
                min_score=0.3,
            ),
            PracticalTestCase(
                name="kirchhoff",
                question="Loi de Kirchhoff ?",
                expected_answer=(
                    "Loi des mailles (KVL) pour un circuit série: la somme des tensions est nulle. "
                    "Loi des nœuds (KCL) pour un circuit parallèle: la somme des courants est nulle. "
                    "La loi d'Ohm U = R × I relie tension, courant et résistance."
                ),
                keywords=["kirchhoff", "maille", "nœud", "noeud", "ohm", "kvl", "kcl"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="voltage_r1",
                question="Tension aux bornes de R1 ?",
                expected_answer=(
                    f"Série: U1 = R1 × I = {r1} × {i_total:.2f} ≈ {r1 * i_total:.1f} V."
                    if not parallel else
                    f"Parallèle: U1 = U = {u} V (même tension aux bornes de chaque branche)."
                ),
                keywords=[f"{u}" if parallel else f"{r1 * i_total:.1f}", "tension", "volt", "u1"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="power",
                question="Puissance totale dissipée ?",
                expected_answer=f"P = U × I = {u} × {i_total:.2f} ≈ {p_total:.1f} W",
                keywords=[f"{p_total:.1f}", "watt", "puissance", "p="],
                min_score=0.3,
            ),
        ],
    )


def _v_mechanical(rng) -> PracticalChallenge:
    couple = rng.choice([200, 300, 500, 800, 1200])
    speed = rng.choice([750, 1000, 1500, 3000])
    temp = rng.choice([40, 60, 80, 120])
    power_kw = couple * 2 * 3.14159 * speed / 60 / 1000
    tau = rng.choice([40, 50, 60])  # MPa allowable
    d_mm = (16 * couple * 1000 / (3.14159 * tau)) ** (1 / 3)
    uid = rng.randrange(10**6)
    return PracticalChallenge(
        id=f"mech-shaft-var-{uid}",
        title=f"Dimensionnement d'un Arbre — variant {uid}",
        domain="mechanical",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Tu dois dimensionner un arbre de transmission pour un système industriel.\n"
            f"Le couple transmis est de {couple} Nm, la vitesse de rotation est de {speed} tr/min.\n"
            f"L'arbre travaille à {temp}°C en continu.\n\n"
            "Questions:\n"
            "1. Quels matériaux pourrais-tu envisager pour cet arbre ?\n"
            "2. Quel critère de résistance est le plus important ici ?\n"
            "3. Quelle est la puissance transmise par l'arbre ?\n"
            f"4. Estime le diamètre minimal pour une contrainte admissible τ = {tau} MPa.\n"
            "5. Quel traitement thermique recommanderais-tu ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="materials",
                question="Quels matériaux envisager ?",
                expected_answer="Acier de traitement (42CrMo4, 30CrNiMo8), acier inoxydable pour corrosion.",
                keywords=["acier", "42crmo4", "30crnimo8", "alliage", "inoxydable"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="criterion",
                question="Critère de résistance ?",
                expected_answer="La résistance à la fatigue (limite d'endurance) car l'arbre subit des charges cycliques.",
                keywords=["fatigue", "endurance", "cyclique", "alternance", "goodman"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="power",
                question="Puissance transmise ?",
                expected_answer=f"P = C × ω = {couple} × 2π × {speed}/60 ≈ {power_kw:.1f} kW",
                keywords=[f"{power_kw:.1f}", "kw", "puissance", "omega", "couple"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="diameter",
                question="Diamètre minimal ?",
                expected_answer=f"τ = 16C/(πd³) → d ≥ (16 × {couple}000 / (π × {tau}))^(1/3) ≈ {d_mm:.0f} mm",
                keywords=[f"{d_mm:.0f}", "mm", "diamètre", "torsion", "d³"],
                min_score=0.2,
            ),
            PracticalTestCase(
                name="heat_treatment",
                question="Traitement thermique ?",
                expected_answer="Trempe + revenu pour améliorer résistance et ténacité. Nitruration possible.",
                keywords=["trempe", "revenu", "nitruration", "ténacité", "durcissement"],
                min_score=0.3,
            ),
        ],
    )


def _v_quality(rng) -> PracticalChallenge:
    old_rate = rng.choice([1.5, 2, 2.5, 3])
    new_rate = round(old_rate * rng.uniform(2.5, 4.0), 1)
    product = rng.choice(["ligne d'assemblage automobile", "ligne d'injection plastique",
                          "ligne de conditionnement", "ligne d'usinage CNC"])
    share = rng.choice([72, 78, 80, 85])
    uid = rng.randrange(10**6)
    return PracticalChallenge(
        id=f"qual-defects-var-{uid}",
        title=f"Analyse Qualité — variant {uid}",
        domain="quality",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            f"Dans une usine, le taux de défauts sur une {product} "
            f"est passé de {old_rate}% à {new_rate}% en deux semaines. "
            f"Le Pareto montre que {share}% des défauts viennent d'une seule cause famille.\n\n"
            "Questions:\n"
            "1. Quelles sont les 5M de la méthode Ishikawa ?\n"
            "2. Comment procéder pour identifier la cause racine ?\n"
            "3. Quel outil statistique utiliser pour prioriser les causes ?\n"
            f"4. Si la ligne produit 10 000 pièces/jour, combien de défauts en plus par jour ?\n"
            "5. Décris la démarche PDCA pour résoudre ce problème."
        ),
        test_cases=[
            PracticalTestCase(
                name="5m",
                question="Quelles sont les 5M ?",
                expected_answer="Méthodes, Matières, Machines, Main d'œuvre, Milieu (parfois + Management).",
                keywords=["méthodes", "matières", "machines", "main", "milieu"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="root_cause_method",
                question="Identifier la cause racine ?",
                expected_answer="Diagramme Ishikawa pour catégoriser, puis 5 Pourquoi pour creuser.",
                keywords=["ishikawa", "5 pourquoi", "whys", "brainstorming", "diagramme"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="pareto",
                question="Outil statistique ?",
                expected_answer=f"Le diagramme de Pareto (80/20). Ici {share}% des défauts viennent d'une cause famille.",
                keywords=["pareto", "80/20", "priorit", "criticité"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="defect_count",
                question="Défauts en plus par jour ?",
                expected_answer=f"({new_rate}% − {old_rate}%) × 10 000 = {round((new_rate - old_rate) * 100)} défauts supplémentaires par jour.",
                keywords=[f"{round((new_rate - old_rate) * 100)}", "défauts", "jour"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="pdca",
                question="Démarche PDCA ?",
                expected_answer="Plan: analyser et planifier. Do: mettre en œuvre. Check: mesurer. Act: standardiser.",
                keywords=["plan", "do", "check", "act", "standardiser"],
                min_score=0.3,
            ),
        ],
    )


def _nw_corner(supply, demand):
    """North-west corner initial solution. Returns (allocations, cost_matrix_used)."""
    alloc = []
    i = j = 0
    s, d = list(supply), list(demand)
    while i < len(s) and j < len(d):
        q = min(s[i], d[j])
        alloc.append((i, j, q))
        s[i] -= q
        d[j] -= q
        if s[i] == 0:
            i += 1
        if d[j] == 0:
            j += 1
    return alloc


def _v_logistics(rng) -> PracticalChallenge:
    caps = sorted(rng.sample([80, 100, 120, 150, 180, 200], 3))
    dems = sorted(rng.sample([60, 80, 100, 120, 140, 150], 4))
    # balance supply >= demand for feasibility
    diff = sum(dems) - sum(caps)
    if diff > 0:
        caps[-1] += diff
    costs = [[rng.choice([4, 6, 8, 12, 16, 20, 24]) for _ in range(4)] for _ in range(3)]
    alloc = _nw_corner(caps, dems)
    nw_cost = sum(q * costs[i][j] for i, j, q in alloc)
    alloc_str = ", ".join(f"{'ABC'[i]}→{j + 1}:{q}" for i, j, q in alloc)
    rows = "\n".join(
        "  " + ", ".join(f"{'ABC'[i]}→{j + 1}:{costs[i][j]}" for j in range(4))
        for i in range(3)
    )
    uid = rng.randrange(10**6)
    return PracticalChallenge(
        id=f"logi-transport-var-{uid}",
        title=f"Problème de Transport — variant {uid}",
        domain="logistics",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Une entreprise a 3 entrepôts (A, B, C) qui doivent livrer 4 clients (1, 2, 3, 4).\n"
            f"Capacités: A={caps[0]}, B={caps[1]}, C={caps[2]} unités\n"
            f"Demandes: 1={dems[0]}, 2={dems[1]}, 3={dems[2]}, 4={dems[3]} unités\n"
            "Coûts de transport (dh/unité):\n" + rows + "\n\n"
            "Questions:\n"
            "1. Quelle méthode utiliser pour résoudre ce problème ?\n"
            "2. Quelle est la solution initiale avec la méthode du coin nord-ouest ?\n"
            f"3. Quel est le coût de cette solution initiale ?\n"
            "4. Comment optimiser la solution ?\n"
            "5. Cite un autre problème logistique que tu saurais modéliser ainsi."
        ),
        test_cases=[
            PracticalTestCase(
                name="method",
                question="Quelle méthode utiliser ?",
                expected_answer="Méthode de transport (programmation linéaire): coin nord-ouest puis MODI ou stepping-stone.",
                keywords=["transport", "linéaire", "coin", "nord-ouest", "modi", "optimis"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="initial_solution",
                question="Solution initiale (coin nord-ouest) ?",
                expected_answer=f"{alloc_str}. On remplit en partant du coin supérieur gauche.",
                keywords=[str(q) for _, _, q in alloc][:4] + ["nord-ouest"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="initial_cost",
                question="Coût de la solution initiale ?",
                expected_answer=f"Coût ≈ {nw_cost} dh (somme des quantités × coûts unitaires).",
                keywords=[f"{nw_cost}", "dh", "coût", "total"],
                min_score=0.2,
            ),
            PracticalTestCase(
                name="optimize",
                question="Comment optimiser ?",
                expected_answer="Méthode MODI ou stepping-stone: coûts marginaux et cycles d'amélioration.",
                keywords=["modi", "stepping", "stone", "marginal", "cycle", "amélioration"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="other_problem",
                question="Autre problème similaire ?",
                expected_answer="Affectation (méthode hongroise), tournées de véhicules (VRP), ordonnancement, gestion de stock.",
                keywords=["affectation", "hongrois", "vrp", "tournée", "stock", "ordonnancement"],
                min_score=0.2,
            ),
        ],
    )


def _v_management(rng) -> PracticalChallenge:
    da = rng.choice([2, 3, 4])
    db = rng.choice([3, 4, 5])
    dc = rng.choice([2, 3, 4])
    dd = rng.choice([1, 2, 3])
    de = rng.choice([1, 2, 3])
    df = 1
    total = da + db + dc + dd + df
    e_slack = total - (da + de + df)
    uid = rng.randrange(10**6)
    return PracticalChallenge(
        id=f"mgmt-gantt-var-{uid}",
        title=f"Planification de Projet — variant {uid}",
        domain="management",
        difficulty="medium",
        estimated_time_minutes=15,
        is_coding=False,
        statement=(
            "Tu dois planifier un projet de développement d'un nouveau produit.\n"
            "Tâches:\n"
            f"- A: Étude de marché ({da} semaines)\n"
            f"- B: Conception ({db} semaines, dépend de A)\n"
            f"- C: Prototypage ({dc} semaines, dépend de B)\n"
            f"- D: Tests ({dd} semaines, dépend de C)\n"
            f"- E: Marketing ({de} semaines, dépend de A)\n"
            f"- F: Lancement ({df} semaine, dépend de D et E)\n\n"
            "Questions:\n"
            "1. Quelle est la durée totale du projet ?\n"
            "2. Quel est le chemin critique ?\n"
            "3. Quelles tâches ont une marge libre ?\n"
            "4. Comment réduire la durée du projet ?\n"
            "5. Quel outil visualises-tu pour suivre le planning ?"
        ),
        test_cases=[
            PracticalTestCase(
                name="total_duration",
                question="Durée totale ?",
                expected_answer=f"{total} semaines (A={da} + B={db} + C={dc} + D={dd} + F={df}).",
                keywords=[f"{total}", "semaines"],
                min_score=0.4,
            ),
            PracticalTestCase(
                name="critical_path",
                question="Chemin critique ?",
                expected_answer=f"A → B → C → D → F ({da}+{db}+{dc}+{dd}+{df} = {total} semaines).",
                keywords=["a", "b", "c", "d", "f", "critique"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="free_slack",
                question="Tâches avec marge ?",
                expected_answer=f"E (Marketing) a une marge libre d'environ {e_slack} semaines.",
                keywords=["e", "marketing", "marge", "libre", f"{e_slack}"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="reduce_duration",
                question="Réduire la durée ?",
                expected_answer="Fast-tracking (paralléliser) ou crashing (ajouter des ressources sur le chemin critique).",
                keywords=["fast", "tracking", "crashing", "parallèle", "ressources", "critique"],
                min_score=0.3,
            ),
            PracticalTestCase(
                name="tool",
                question="Outil de suivi ?",
                expected_answer="Diagramme de Gantt, PERT, ou un outil comme MS Project / Trello / Jira.",
                keywords=["gantt", "pert", "planning", "ms project", "jira", "trello"],
                min_score=0.3,
            ),
        ],
    )


_VARIANT_GENERATORS = {
    "electrical": _v_electrical,
    "mechanical": _v_mechanical,
    "quality": _v_quality,
    "logistics": _v_logistics,
    "management": _v_management,
}

# Generated variants are cached so that /submit can resolve their IDs later.
_VARIANT_CACHE: Dict[str, PracticalChallenge] = {}


def generate_variant_challenge(domain: str, rng=None) -> Optional[PracticalChallenge]:
    """Generate a randomized challenge variant for a domain.

    Args:
        domain: Domain key (electrical, mechanical, quality, logistics, management)
        rng: optional random.Random instance (for reproducible tests)

    Returns:
        A new PracticalChallenge, or None if the domain has no generator.
    """
    import random as _random
    rng = rng or _random.Random()
    gen = _VARIANT_GENERATORS.get(domain.lower().strip())
    if not gen:
        return None
    challenge = gen(rng)
    _VARIANT_CACHE[challenge.id] = challenge
    return challenge


# ── Registry ───────────────────────────────────────────────────

_DOMAIN_CHALLENGES: List[PracticalChallenge] = [
    _electrical_ohms_law_challenge(),
    _electrical_plc_challenge(),
    _mechanical_material_challenge(),
    _quality_root_cause_challenge(),
    _logistics_optimization_challenge(),
    _management_project_challenge(),
]


def get_challenges_by_domain(domain: str) -> List[PracticalChallenge]:
    """Get all practical challenges for a given domain.

    Args:
        domain: Domain key (electrical, mechanical, quality, logistics, management, programming)

    Returns:
        List of challenges matching the domain
    """
    domain_lower = domain.lower().strip()
    matches = [c for c in _DOMAIN_CHALLENGES if c.domain == domain_lower]
    if not matches:
        matches = [c for c in _DOMAIN_CHALLENGES if domain_lower in c.domain or c.domain in domain_lower]
    return matches


def get_all_practical_challenges() -> List[PracticalChallenge]:
    """Get all available practical challenges."""
    return _DOMAIN_CHALLENGES


def get_challenge_by_id(challenge_id: str) -> Optional[PracticalChallenge]:
    """Get a specific challenge by ID (static registry or generated variant)."""
    if challenge_id in _VARIANT_CACHE:
        return _VARIANT_CACHE[challenge_id]
    for c in _DOMAIN_CHALLENGES:
        if c.id == challenge_id:
            return c
    return None


def score_practical_challenge(
    challenge: PracticalChallenge,
    answers: Dict[str, str],
) -> Dict[str, Any]:
    """Score a practical challenge submission.

    Args:
        challenge: The practical challenge
        answers: Dict of {test_case_name: answer_text}

    Returns:
        Scoring results with per-question scores and overall
    """
    results = []
    total_score = 0.0

    for tc in challenge.test_cases:
        answer = answers.get(tc.name, "")
        score = _score_text_answer(answer, tc.expected_answer, tc.keywords)
        passed = score >= tc.min_score
        results.append({
            "name": tc.name,
            "question": tc.question,
            "score": round(score, 3),
            "passed": passed,
            "min_required": tc.min_score,
            "feedback": "Correct" if passed else "Incomplete — review the key concepts",
        })
        total_score += score

    overall = total_score / len(challenge.test_cases) if challenge.test_cases else 0
    passed_count = sum(1 for r in results if r["passed"])

    return {
        "challenge_id": challenge.id,
        "challenge_title": challenge.title,
        "domain": challenge.domain,
        "overall_score": round(overall * 100, 1),
        "passed": passed_count,
        "total": len(challenge.test_cases),
        "results": results,
        "recommendation": "excellent" if overall >= 0.8 else ("good" if overall >= 0.6 else ("borderline" if overall >= 0.4 else "needs_improvement")),
    }


def _score_text_answer(answer: str, expected: str, keywords: List[str]) -> float:
    """Score a text answer against expected answer and keywords.

    Returns score in [0, 1].
    """
    if not answer or not answer.strip():
        return 0.0

    answer_lower = answer.lower()
    expected_lower = expected.lower()

    keyword_hits = sum(1 for kw in keywords if kw.lower() in answer_lower)
    keyword_score = keyword_hits / max(len(keywords), 1)

    answer_words = set(answer_lower.split())
    expected_words = set(expected_lower.split())
    if not expected_words:
        overlap_score = 0
    else:
        overlap = len(answer_words & expected_words) / len(expected_words)
        overlap_score = min(overlap, 1.0)

    final = keyword_score * 0.6 + overlap_score * 0.4
    return min(final, 1.0)
