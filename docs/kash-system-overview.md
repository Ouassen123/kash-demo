# KASH Platform — Vue d'ensemble du système & calcul des scores

> Document de référence généré le 14 août 2026.
> Résume l'état d'avancement, les 4 modules, leur fonctionnement détaillé, et les formules de calcul des scores.

---

## 1. Architecture générale

```
Frontend (Next.js, port 3002)
  ↓ HTTP /api/v1/*
Backend (FastAPI, port 8000, Docker)
  ├── Module Knowledge   → /api/v1/knowledge/*
  ├── Module Attitude    → /api/v1/abilities/*  (anciennement "abilities")
  ├── Module Skills      → /api/v1/skills/*
  ├── Module Habits      → /api/v1/habits/*
  └── Module Intelligence → /api/v1/intelligence/*  (agrégateur KASH)
Database (PostgreSQL 15, Docker)
  ├── Table users
  ├── Table user_assessments (générique, tous modules)
  ├── Table knowledge_assessments
  ├── Table abilities_assessments
  ├── Table skills_assessments
  └── Table intelligence_assessments
```

### Stack technique

- **Backend** : FastAPI + SQLAlchemy ORM + PostgreSQL 15
- **NLP** : spaCy (modèle `fr_core_news_md` ou fallback)
- **ML** : scikit-learn (TF-IDF + KNN), modèle de classification de filière
- **Code analysis** : CodeAnalyzer + CodeAnalysisEngine (analyse statique multi-langage)
- **Frontend** : Next.js + TypeScript + Tailwind CSS
- **Infra** : Docker Compose (postgres + pgAdmin + API), volume mount `../:/app` avec `--reload`

### Authentification

- Mode debug : utilisateur de développement automatique (`dev.student@kash.local`)
- Mode production : Firebase Auth (token Bearer dans `Authorization` header)
- Le frontend stocke le token dans `localStorage` sous la clé `kash_token`

---

## 2. Les 4 modules KASH en détail

### 2.1 Module Knowledge (K — Connaissance)

**Objectif** : Analyser le CV d'un étudiant pour extraire ses compétences, les enrichir avec la taxonomie ESCO/O\*NET, prédire sa filière, et calculer un score de connaissance.

**Endpoints API** :
- `POST /api/v1/knowledge/upload-cv` — Upload d'un fichier CV (PDF, DOCX, TXT)
- `POST /api/v1/knowledge/analyze` — Analyse directe de texte CV
- `GET /api/v1/knowledge/profile` — Profil de connaissance agrégé
- `GET /api/v1/knowledge/assessments` — Historique des analyses
- `GET /api/v1/knowledge/model-status` — Statut du modèle ML

**Pipeline d'analyse** (`knowledge_service.py:analyze_cv`) :

1. **Extraction de texte** : PDF (pypdf), DOCX (python-docx), ou texte brut
2. **NLP Analysis** : `CVAnalyzer.analyze_cv()` parse le CV et extrait :
   - `contact_info` : nom, email, téléphone
   - `experience` : liste des expériences professionnelles
   - `education` : diplômes et formations
   - `skills` : compétences techniques détectées
   - `projects` : projets mentionnés
   - `certifications` : certifications (format dict : `{name, issuer, date, ...}`)
   - `languages` : langues parlées
3. **Prédiction ML de filière** : `knowledge_model.predict()` utilise un classifieur TF-IDF + KNN entraîné sur un corpus de CVs de référence. Fallback par mots-clés si le modèle n'est pas entraîné ou incompatibilité de version.
4. **Enrichissement taxonomique** : `EnrichmentService.enrich_cv_analysis()` mappe les compétences extraites vers la taxonomie ESCO (skills) et O\*NET (occupations)
5. **Calcul du score** : `_calculate_knowledge_scores()` (voir section 3.1)
6. **Persistance** : `UserAssessment` + `KnowledgeAssessment` en base

**Fichier clé** : `src/modules/knowledge/knowledge_service.py`

---

### 2.2 Module Attitude (A — Attitude / Aptitudes cognitives)

> Note : Le module est nommé "abilities" dans le code pour des raisons historiques, mais correspond au "A" de KASH (Attitude).

**Objectif** : Évaluer les aptitudes cognitives de l'étudiant via des quiz adaptatifs (logique, raisonnement, créativité, persistance, métacognition).

**Endpoints API** :
- `POST /api/v1/abilities/start` — Démarrer un quiz (type, domaine, nb questions, adaptatif)
- `POST /api/v1/abilities/submit-answer` — Soumettre une réponse
- `GET /api/v1/abilities/profile` — Profil d'attitude agrégé
- `GET /api/v1/abilities/assessments` — Historique des évaluations

**Pipeline** (`abilities_service.py`) :

1. **Démarrage** : `QuizEngine.create_quiz_session()` crée une session avec :
   - `quiz_type` : `cognitive`, `behavioral`, ou `technical`
   - `domain` : `memory`, `attention`, `processing_speed`, `executive_function`, `language`, `visual_spatial`, `problem_solving`, `creativity`
   - `adaptive` : si `True`, la difficulté s'ajuste selon les réponses
2. **Questions adaptatives** : Le moteur sélectionne la prochaine question selon la difficulté courante et les réponses précédentes
3. **Scoring** : `CognitiveScorer.score_session()` évalue chaque réponse sur 6 dimensions :
   - `logic` : mots-clés (because, therefore, since, thus, pattern, ...)
   - `reasoning` : (step, first, next, then, solve, approach, ...)
   - `creativity` : (imagine, story, unique, invent, design, ...)
   - `originality` : (original, novel, fresh, innovative, ...)
   - `persistence` : (try, retry, keep, continue, effort, ...)
   - `metacognition` : (think, reflect, understand, plan, strategy, ...)
4. **Persistance** : `UserAssessment` (type `abilities`) + `AbilitiesAssessment`

**Fichiers clés** :
- `src/modules/abilities/abilities_service.py`
- `src/modules/abilities/text_tests/scoring.py`
- `src/modules/abilities/quiz_engine.py`

---

### 2.3 Module Skills (S — Compétences pratiques)

**Objectif** : Évaluer les compétences techniques de codage via l'analyse de dépôts GitHub ou de projets uploadés.

**Endpoints API** :
- `POST /api/v1/skills/analyze-github` — Analyser un repo GitHub
- `POST /api/v1/skills/analyze-upload` — Analyser des fichiers uploadés
- `GET /api/v1/skills/profile` — Profil de compétences agrégé
- `GET /api/v1/skills/coding-challenges` — Liste des challenges de codage
- `POST /api/v1/skills/coding-challenges/submit` — Soumettre une solution
- `POST /api/v1/skills/github/link` — Lier un repo GitHub à un apprenant
- `GET /api/v1/skills/mini-project/dashboard` — Dashboard d'évaluation

**Pipeline** (`skills_service.py`) :

1. **Source GitHub** : `GitHubClient.analyze_repository()` récupère :
   - Métadonnées du repo (stars, forks, langages)
   - Fichiers de code (jusqu'à 50 fichiers max)
   - Activité de commits et collaboration
2. **Source Upload** : `analyze_code_upload()` analyse des fichiers directement uploadés
3. **Analyse de code** : `CodeAnalyzer.analyze_repository()` + `CodeAnalysisEngine.analyze()` :
   - Détection des langages de programmation
   - Métriques de qualité (complexité cyclomatique, duplication, documentation)
   - Détection de compétences techniques (par catégorie)
   - Score de meilleures pratiques (best practices)
   - Findings par sévérité (critical, high, medium, low, info)
4. **Calcul du score** : `_calculate_skills_scores()` (voir section 3.3)
5. **Persistance** : `UserAssessment` (type `skills`) + `SkillsAssessment`
6. **Artéfacts** : Sauvegarde versionnée par commit SHA dans `data/skills/code_analysis/`

**Fichiers clés** :
- `src/modules/skills/skills_service.py`
- `src/modules/skills/code_analyzer.py`
- `src/modules/skills/code_analysis/` (engine, context, store)
- `src/modules/skills/github/` (sync, link_registry)

---

### 2.4 Module Habits (H — Habitudes / Entretien multimodal)

**Objectif** : Évaluer les habitudes comportementales via un entretien vidéo/audio/texte avec analyse multimodale (clarté, pertinence, engagement, confiance).

**Endpoints API** :
- `POST /api/v1/habits/interview/analyze` — Analyser un entretien (texte + audio + vidéo)

**Pipeline** (`habits_service.py:analyze_interview`) :

1. **Input** : `InterviewAnalysisRequest` contenant :
   - `answers` : liste de `{question_id, question_text, answer_text}`
   - `audio_base64` : (optionnel) audio encodé en base64
   - `video_frames_base64` : (optionnel) frames vidéo encodées en base64
   - `browser_attention_events` : (optionnel) événements d'attention navigateur
   - `industry` : (optionnel) secteur cible pour ajustement des poids

2. **Scoring texte** (toujours exécuté) :
   - **Clarity** (`ClarityScorer`) : analyse spaCy de la structure de phrase, cohérence, lisibilité
   - **Relevance** (`RelevanceScorer`) : similarité sémantique entre question et réponse
   - **Engagement** : heuristique basée sur longueur (courbe gaussienne centrée sur 150 mots) + densité de verbes d'action (60% longueur + 40% verbes)
   - **Confidence** : démarre à 100, pénalisé par la densité de hedging words (maybe, perhaps, pense, semble, ...)

3. **Scoring vocal** (si audio fourni) :
   - `VoiceAnalyzer.analyze_audio()` → `VoiceMetrics` (speech_rate, volume_db, pitch_variation, pause_ratio, fluency_score)
   - Fluency score intégré au composite

4. **Scoring facial** (si vidéo fournie) :
   - `FaceAnalyzer.analyze_video_frames()` → émotions détectées (happy, sad, angry, surprised, ...)
   - Indicateur de stress facial
   - Confidence faciale

5. **Composite score** : `CompositeScorer.compute_score()` (voir section 3.4)

6. **Profil comportemental** : `InterviewAnalyzer.analyze_behavioral_profile()` génère :
   - `communication_style` : structured / spontaneous / analytical / narrative
   - `motivation_level` : high / medium / low
   - `self_awareness` : high / medium / low
   - `stress_indicators` : low / moderate / high
   - `overall_recommendation` : recommended / borderline / not_recommended

7. **Persistance** : `UserAssessment` (type `habits`)

**Fichiers clés** :
- `src/modules/habits/habits_service.py`
- `src/modules/habits/scoring/clarity_scorer.py`
- `src/modules/habits/scoring/relevance_scorer.py`
- `src/modules/habits/scoring/composite_scorer.py`
- `src/modules/habits/voice_analyzer.py`
- `src/modules/habits/face_analyzer.py`
- `src/modules/habits/interview_analyzer.py`

---

## 3. Calcul des scores — Formules détaillées

### 3.1 Score Knowledge (Connaissance)

**Fichier** : `knowledge_service.py:_calculate_knowledge_scores()`

```
raw_score = (
    parsing_confidence   × 0.15 +
    skill_score          × 0.35 +
    knn_score            × 0.15 +
    occupation_score     × 0.10 +
    experience_score     × 0.15 +
    education_score      × 0.10
)
normalized_score = raw_score × 100   (échelle 0–100)
```

Où :
- **parsing_confidence** : confiance d'extraction NLP (0–1), boostée si skills/expérience trouvés
- **skill_score** = `max(skill_taxonomy_score, skill_extraction_score × 0.6)`
  - `skill_taxonomy_score` = `0.5 × match_ratio + 0.5 × avg_confidence` (match ESCO)
  - `skill_extraction_score` = `min(n_skills / 10, 1.0)` (10+ skills = score max)
- **knn_score** : similarité TF-IDF + KNN vs corpus de CVs de référence (0–1)
- **occupation_score** : `0.5 × match_ratio + 0.5 × avg_confidence` (match O\*NET)
- **experience_score** = `min(n_experiences / 5, 1.0)` (5+ expériences = score max)
- **education_score** : 0.5 (base), 0.7 (Bachelor), 0.85 (Master), 1.0 (PhD)

**Confidence** :
```
confidence = min(1.0, parsing_confidence × 0.3 + skill_score × 0.4 + knn_score × 0.3)
```

**Domain breakdown** (retourné dans la réponse) :
- `parsing_quality`, `skill_matching`, `tfidf_knn_similarity`, `occupation_matching`, `experience_level`, `education_level` (tous × 100)

---

### 3.2 Score Attitude (Aptitudes cognitives)

**Fichier** : `abilities/text_tests/scoring.py:CognitiveScorer`

**Score par réponse** (0–1 par dimension) :
```
dimension_score = keyword_score × 0.7 + length_factor × 0.3
```
- `keyword_score` = proportion de mots-clés de la dimension trouvés dans la réponse
- `length_factor` = `min(word_count / 20, 1.0)` (20+ mots = score max)

**Score global de session** :
```
overall_score = mean(dimension_means)
overall_confidence = mean(response_confidences)
confidence_band = [overall_score - 0.1×(1-confidence), overall_score + 0.1×(1-confidence)]
```

**Flags de qualité** : `low_score` (<0.3), `inconsistent` (variance >0.7), `too_short` (<5 mots), `too_fast` (<10s), `no_keywords`

**Dans le KASH scorer** (`kash_scorer.py:_score_abilities`) :
```
abilities_score = avg_quiz_score × 0.5 + domain_averages_mean × 0.3 + mastery_bonus × 0.2
```
- `avg_quiz_score` : moyenne des scores de quiz
- `domain_averages_mean` : moyenne des scores par domaine cognitif
- `mastery_bonus` : `min(advanced_count × 5, 25)` (bonus pour domaines maîtrisés)

---

### 3.3 Score Skills (Compétences pratiques)

**Fichier** : `skills_service.py:_calculate_skills_scores()`

#### Cas GitHub (avec données repo) :
```
raw_score = (
    code_quality         × 0.25 +
    skill_proficiency    × 0.25 +
    technical_diversity  × 0.15 +
    collaboration_score  × 0.15 +
    complexity_score     × 0.10 +
    activity_score       × 0.10
)
```
Où :
- `code_quality`, `skill_proficiency`, `technical_diversity` : issus de `CodeAnalyzer`
- `collaboration_score` : 50 (base) + 30 (si collaboratif) + 20 (si >1 auteur)
- `complexity_score` = `min(project_complexity × 10, 100)`
- `activity_score` = `min(avg_commits_per_week × 2, 100)`

#### Cas Upload (sans données repo) :
```
raw_score = (
    code_quality         × 0.30 +
    skill_proficiency    × 0.30 +
    technical_diversity  × 0.20 +
    best_practices       × 0.20
)
```

**Confidence** :
- GitHub : `0.5 + 0.2 (files>0) + 0.1 (languages>0) + 0.1 (commits>0) + 0.1 (collab>1)`, max 1.0
- Upload : `min(0.3 + files_analyzed × 0.02, 1.0)`

**Grade** : A (≥90), B (≥80), C (≥70), D (≥60), F (<60)

---

### 3.4 Score Habits (Entretien multimodal)

**Fichier** : `habits/scoring/composite_scorer.py:CompositeScorer.compute_score()`

Le composite sélectionne dynamiquement les poids selon les modalités présentes :

#### Mode texte uniquement :
```
composite = clarity × 0.30 + relevance × 0.30 + engagement × 0.25 + confidence × 0.15
```

#### Mode texte + voix :
```
composite = clarity × 0.25 + relevance × 0.25 + engagement × 0.20 + confidence × 0.20 + fluency × 0.10
```

#### Mode texte + voix + vidéo :
```
composite = clarity × 0.20 + relevance × 0.20 + engagement × 0.15 +
            confidence_voice × 0.20 + confidence_face × 0.15 + fluency × 0.10
```

**Ajustement par industrie** (léger repondération) :
- Technology/Engineering : clarity +0.03, engagement -0.02, relevance -0.01
- Management/Business : engagement +0.03, clarity -0.01, relevance -0.02
- Puis normalisation pour que la somme = 1.0

**Sous-scores** :
- **Clarity** (0–100) : `ClarityScorer.score_answers()` — analyse spaCy de structure, cohérence
- **Relevance** (0–100) : `RelevanceScorer.score_answers()` — similarité question/réponse
- **Engagement** (0–100) : `length_factor × 0.6 + verb_factor × 0.4` (× 100)
  - `length_factor` : courbe gaussienne centrée sur 150 mots
  - `verb_factor` : densité de verbes d'action (cap à 0.3 = 100%)
- **Confidence** (0–100) : `100 - hedge_density_penalty` (texte), combiné voix/visage si disponible
- **Fluency** (0–100) : issu de `VoiceMetrics.fluency_score`

**Résultat** : `composite_score` (0–100), `score_breakdown` (détail par composant), `behavioral_profile`, `strengths`, `improvement_areas`

---

## 4. Module Intelligence — L'agrégateur KASH

**Objectif** : Collecter les scores des 4 modules et calculer un score global de "Career Readiness" avec explicabilité SHAP.

**Endpoints API** :
- `POST /api/v1/intelligence/assess` — Générer l'évaluation complète
- `GET /api/v1/intelligence/profile` — Profil d'intelligence agrégé
- `GET /api/v1/intelligence/assessments` — Historique

**Pipeline** (`intelligence_service.py:generate_comprehensive_intelligence`) :

1. **Collecte** : `_collect_user_assessments()` récupère toutes les évaluations de l'utilisateur par domaine (knowledge, attitude, skills, habits)
2. **Scoring KASH** : `KASHScorer.calculate_comprehensive_score()` (voir section 5)
3. **Explicabilité SHAP** : `SHAPExplainer` génère :
   - `feature_importance` : importance de chaque domaine dans le score global
   - `assessment_impacts` : impact de chaque évaluation individuelle
   - `recommendation_explanations` : justification des recommandations
4. **Recommandations** : Basées sur les forces/faiblesses, le stade de carrière, l'industrie cible
5. **Persistance** : `UserAssessment` (type `intelligence`) avec `result_data` complet

---

## 5. Score KASH Global — Formule agrégée

**Fichier** : `intelligence/kash_scorer.py:KASHScorer.calculate_comprehensive_score()`

### Poids par défaut :
```
K (Knowledge)  = 0.25
A (Attitude)   = 0.25
S (Skills)     = 0.30
H (Habits)     = 0.20
```

### Poids par industrie :
| Industrie | K | A | S | H |
|-----------|------|------|------|------|
| Technology | 0.25 | 0.20 | 0.35 | 0.20 |
| Healthcare | 0.35 | 0.25 | 0.20 | 0.20 |
| Business | 0.25 | 0.30 | 0.20 | 0.25 |
| Education | 0.30 | 0.30 | 0.20 | 0.20 |
| Electrical | 0.25 | 0.20 | 0.35 | 0.20 |
| Mechanical | 0.25 | 0.20 | 0.35 | 0.20 |
| Quality | 0.25 | 0.20 | 0.25 | 0.30 |
| Logistics | 0.25 | 0.30 | 0.25 | 0.20 |

### Formule globale :
```
overall_score = Σ(domain_score × weight)   pour chaque domaine K, A, S, H
overall_confidence = mean(domain_confidences)
```

### Stades de carrière :
| Score | Stade |
|-------|-------|
| 0–40 | Explorer |
| 40–55 | Beginner |
| 55–70 | Intermediate |
| 70–85 | Advanced |
| 85–100 | Expert |

### Scoring par domaine dans KASH :

**Knowledge** (`_score_knowledge`) :
```
knowledge_score = avg_cv_score × 0.6 + min(skills_mapped × 2, 100) × 0.2 + min(occupation_matches × 5, 100) × 0.2
```

**Attitude** (`_score_attitude`) :
```
attitude_score = avg_attitude × 0.5 + avg_stress_resistance × 0.25 + avg_adaptability × 0.25
```

**Skills** (`_score_skills`) :
```
skills_score = avg_project_score × 0.5 + avg_technical_diversity × 0.3 + collaboration_bonus × 0.2
```

**Habits** (`_score_habits`) :
```
habits_score = avg_habits × 0.5 + avg_routine_strength × 0.25 + avg_perseverance × 0.25
```

---

## 6. État d'avancement (14 août 2026)

### Ce qui fonctionne ✅

- **Module Knowledge** : Upload CV (PDF/DOCX/TXT) → analyse NLP → enrichissement ESCO/O\*NET → prédiction filière ML → score → persistance DB. **Testé et validé** (POST 200, CV analysé en ~3s)
- **Module Attitude** : Quiz adaptatif avec scoring cognitif (6 dimensions). Service et API opérationnels.
- **Module Skills** : Analyse GitHub + upload de code. CodeAnalyzer + CodeAnalysisEngine avec findings par sévérité. Persistance versionnée par commit.
- **Module Habits** : Entretien multimodal (texte + audio + vidéo). Scoring clarity/relevance/engagement/confidence/fluency. Profil comportemental. **Testé avec payload multimodal**.
- **Module Intelligence** : Agrégateur KASH avec poids par industrie, explicabilité SHAP, recommandations.
- **Infrastructure** : Docker Compose (PostgreSQL + pgAdmin + API), CORS configuré avec origins explicites, `expire_on_commit=False` pour stabilité SQLAlchemy.
- **Frontend** : Next.js avec pages dashboard, upload CV, quiz, entretien. API client (`lib/api.ts`) avec authentification token.

### Bugs récents corrigés 🔧

| Bug | Cause | Fix | Fichier |
|-----|-------|-----|---------|
| 500 sur upload-cv (`NoneType.key`) | `expire_on_commit=True` (default SQLAlchemy) | `expire_on_commit=False` | `database.py:33` |
| NetworkError CORS | `["*"]` origins + pas de headers CORS sur 500 | Origins explicites + `allow_credentials=True` | `main.py:69-80` |
| Validation Pydantic certifications | `List[str]` mais le parser retourne des dicts | `List[Any]` | `schemas/knowledge.py:66` |
| Rollback secondaire | `db.rollback()` crash sur session commitée | `try/except` autour du rollback | `knowledge_service.py:338` |

### À faire / Améliorations futures 📋

- Entraîner le modèle ML de filière avec plus de CVs réels
- Améliorer le parsing CV pour les formats complexes (tableaux, colonnes)
- Connecter le module Habits avec de vrais modèles d'analyse audio (whisper) et vidéo (MediaPipe)
- Implémenter les reviewer overrides pour Skills (structure en place, UI à faire)
- Ajouter des tests automatisés end-to-end pour les 4 modules
- Déployer en production (CI/CD, variables d'environnement, Firebase Auth)
