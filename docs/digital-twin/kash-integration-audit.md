# KASH Integration Audit — Avant Digital Twin

> Audit réalisé sur le projet KASH existant, **sans modification du comportement**.
> Objectif : identifier ce qui peut être réutilisé pour une future architecture Digital Twin.

---

## 1. Résumé exécutif

KASH est déjà une plateforme **fonctionnelle** et **modulaire** autour des 4 domaines métiers : Knowledge, Attitude/Abilities, Skills, Habits, avec une couche d’agrégation Intelligence.

L’architecture actuelle est solide pour servir de socle à un Digital Twin, car elle fournit déjà :

- des **assessments persistés** en base;
- des **scores normalisés** par domaine;
- des **profils agrégés** par utilisateur;
- des **explications** et **recommandations**;
- une **API FastAPI** bien segmentée;
- une **UI Next.js** orientée deep-dive par module.

Le Digital Twin peut donc s’adosser à cette base au lieu de la remplacer.

---

## 2. Architecture actuelle

### 2.1 Frontend

- **Framework** : Next.js 14 + TypeScript + Tailwind CSS
- **Rendu** : App Router (`frontend/app`)
- **État** : React Query + providers globaux
- **Navigation** : dashboard central + pages deep-dive par module
- **Intégrations UI principales** :
  - dashboard global
  - deep-dive Knowledge
  - deep-dive Skills
  - deep-dive Attitude/Abilities
  - intelligence insights

### 2.2 Backend

- **Framework** : FastAPI
- **ORM** : SQLAlchemy
- **Auth** : Firebase + JWT session tokens + mode dev local
- **Observabilité** : logs structurés + OpenTelemetry + métriques
- **Stockage** : PostgreSQL 15
- **Analyse** : spaCy, scikit-learn, SHAP, LightGBM, NLP et analyse code

### 2.3 Modèle de données

Le backend est centré sur :

- `User`
- `UserSession`
- `UserAssessment`
- tables spécialisées par module :
  - `KnowledgeAssessment`
  - `AbilitiesAssessment`
  - `SkillsAssessment`
  - `IntelligenceAssessment`
  - `HabitsAssessment`
- profil KASH : `KashProfile`
- prédictions et carrière : `IntelligencePrediction`, `CareerPath`, `SkillTaxonomy`

---

## 3. Diagramme des flux

```text
[Frontend Next.js]
   ├── dashboard global
   ├── deep-dive Knowledge
   ├── deep-dive Attitude/Abilities
   ├── deep-dive Skills
   └── intelligence insights
        ↓
[FastAPI API /api/v1]
   ├── /auth
   ├── /knowledge
   ├── /abilities
   ├── /attitude
   ├── /skills
   ├── /habits
   ├── /psychometric
   ├── /practical
   └── /intelligence
        ↓
[Services métier]
   ├── CV / ESCO / O*NET / ML knowledge
   ├── quiz adaptatif et scoring cognitif
   ├── code analysis / GitHub / practical challenges
   ├── interview multimodal / habits scoring
   └── aggregation KASH + SHAP explainability
        ↓
[PostgreSQL]
   ├── users
   ├── user_sessions
   ├── user_assessments
   ├── module-specific assessment tables
   └── KASH / career tables
```

---

## 4. Endpoints API réutilisables

### 4.1 Auth

Base : `/api/v1/auth`

- `POST /login`
- `GET /me`
- `PUT /me`
- `GET /sessions`
- `POST /logout`
- `POST /logout-all`
- `POST /dev-token`

### 4.2 Knowledge

Base : `/api/v1/knowledge`

- `POST /analyze-cv`
- `POST /upload-cv`
- `GET /assessments`
- `GET /assessments/{assessment_id}`
- `DELETE /assessments/{assessment_id}`
- `GET /profile`
- `POST /search-esco`
- `POST /upload-training-cv`
- `GET /training-cvs`
- `GET /training-history`
- `POST /train-model`
- `POST /predict-filiere`
- `POST /predict-filiere-pdf`
- `GET /model-status`

### 4.3 Attitude / Abilities

Base : `/api/v1/abilities`

- `POST /start`
- `POST /submit-answer`
- `GET /assessments`
- `GET /assessments/{assessment_id}/status`
- `GET /assessments/{assessment_id}/results`
- `GET /profile`
- `GET /available-assessments`
- `GET /sessions/{session_id}`

Base complémentaire : `/api/v1/attitude`

- `GET /questions`
- `POST /interview/analyze`

### 4.4 Skills

Base : `/api/v1/skills`

- `POST /analyze-github`
- `POST /analyze-upload`
- `GET /assessments`
- `GET /assessments/{assessment_id}`
- `GET /profile`
- `GET /coding-challenges`
- `POST /coding-challenges/submit`
- `POST /github/links`
- `GET /github/links`
- `POST /github/sync`
- `GET /github/sync/{submission_id}`
- `GET /github/sync-history`
- `GET /mini-project/dashboard`
- `GET /mini-project/submissions/{submission_id}`
- `GET /mini-project/history/{learner_id}`
- `POST /reviewer/override`
- `GET /reviewer/override-history`
- `POST /reviewer/dashboard`
- `POST /reviewer/templates`
- `POST /reviewer/validate`

Base complémentaire : `/api/v1/practical`

- `GET /challenges`
- `GET /challenges/{challenge_id}`
- `POST /submit`
- `POST /recommend`
- `POST /recommend-pdf`

### 4.5 Habits

Base : `/api/v1/habits`

- `POST /interview/analyze`

Base complémentaire : `/api/v1/habits/psychometric`

- `GET /questions`
- `GET /dimensions`
- `POST /submit`

### 4.6 Intelligence

Base : `/api/v1/intelligence`

- `POST /assess`
- `GET /assessments`
- `GET /assessments/{assessment_id}`
- `DELETE /assessments/{assessment_id}`
- `GET /profile`
- `POST /career-path`
- `POST /skill-gaps`
- `GET /kash-scores`
- `GET /feature-importance`
- `GET /recommendations`
- `GET /career-insights`

### 4.7 Admin

Base : `/api/v1/admin`

- `GET /stats`
- `GET /candidates`
- `POST /candidates`
- `GET /candidates/{candidate_id}`
- `PATCH /candidates/{candidate_id}`
- `DELETE /candidates/{candidate_id}`
- `GET /activity`
- `GET /candidates/{candidate_id}/assessments`

---

## 5. Modèles SQLAlchemy réutilisables

### Table / modèle principal

- `users`
  - identité, provider auth, statut, profil JSON
- `user_sessions`
  - session token, device info, expiration, activité
- `user_assessments`
  - tronc commun de tous les modules
  - type, status, raw/normalized score, confidence, input/result JSON

### Tables spécialisées

- `knowledge_assessments`
  - CV analysé, taxonomie ESCO/O*NET, gaps, scores de domaine
- `abilities_assessments`
  - quiz, difficulté, résultats cognitifs / comportementaux
- `skills_assessments`
  - source GitHub/upload, langues, métriques code, progression
- `intelligence_assessments`
  - poids KASH, SHAP, career paths, gaps, explanations
- `habits_assessments`
  - score composite, breakdown, profil comportemental, modalités

### Modèles KASH / carrière

- `kash_profiles`
  - score global, breakdown, recommandations, gaps
- `intelligence_predictions`
  - valeurs prédictives et SHAP
- `career_paths`
  - référentiel des métiers et exigences
- `skill_taxonomy`
  - taxonomie de compétences par domaine KASH

---

## 6. Tables PostgreSQL identifiées

Même si le schéma peut évoluer via `create_tables()`, les tables observées sont :

- `users`
- `user_sessions`
- `user_assessments`
- `knowledge_assessments`
- `abilities_assessments`
- `skills_assessments`
- `intelligence_assessments`
- `habits_assessments`
- `kash_profiles`
- `intelligence_predictions`
- `career_paths`
- `skill_taxonomy`

Enums importants :

- `assessment_type_enum`
- `assessment_status_enum`
- `auth_provider_enum`
- `skill_domain_enum`

---

## 7. Services métier

### Knowledge

- `KnowledgeService`
- `CVAnalyzer`
- `EnrichmentService`
- modèle ML de filière (`knowledge_model`)
- scoring TF-IDF + KNN

### Attitude / Abilities

- `AttitudeService`
- `QuizEngine`
- couches de scoring cognitif et adaptatif

### Skills

- `SkillsService`
- `CodeAnalyzer`
- `CodeAnalysisEngine`
- `GitHubClient`
- `GitHubSyncManager`
- `MiniProjectEvaluationManager`
- `CodingChallenge` / `practical challenges`

### Habits

- `HabitsService`
- `ClarityScorer`
- `RelevanceScorer`
- `CompositeScorer`
- `InterviewAnalyzer`
- `VoiceAnalyzer`
- `FaceAnalyzer`
- `PsychometricScorer`

### Intelligence

- `IntelligenceService`
- `KASHScorer`
- `SHAPExplainer`

### Auth

- `AuthService`
- `get_current_user`
- `get_auth_service`

---

## 8. Systèmes de scoring

### Knowledge

- extraction NLP
- ESCO/O*NET mapping
- score de similarité TF-IDF + KNN
- score final normalisé 0–100

### Attitude / Abilities

- quiz adaptatif
- score par dimension cognitive
- agrégation de session
- confidence bands

### Skills

- score GitHub / repository
- score code upload
- score practical challenge
- score basé sur qualité, diversité, activité, complexité

### Habits

- text scoring : clarity, relevance, engagement, confidence
- audio scoring : fluency, voice confidence
- face scoring : stress indicator, face confidence
- composite score multimodal pondéré

### Intelligence

- pondération K/A/S/H
- ajustements par industrie
- SHAP pour expliquer les contributions
- recommandations orientées carrière

---

## 9. Authentification

Le système d’auth est déjà en place et doit être conservé.

### Fonctionnement

- **Production** : Firebase ID token vérifié par `firebase_admin`
- **Session** : JWT signé avec `SECRET_KEY`
- **Utilisateur courant** : récupéré via `Authorization: Bearer <token>`
- **Dev mode** : fallback local `dev.student@kash.local`

### Entités impliquées

- `User`
- `UserSession`

### Risques d’intégration

- le Digital Twin devra respecter le même flux Bearer token
- les environnements sans Firebase doivent conserver le mode dev
- attention aux objets SQLAlchemy expirés après commit

---

## 10. Stockage des assessments

Le stockage est déjà standardisé.

### Chaîne de persistance

1. création de `UserAssessment`
2. remplissage des données d’entrée dans `input_data`
3. sauvegarde du résultat détaillé dans `result_data`
4. création de la table spécialisée du module
5. commit final

### Avantages pour le Digital Twin

- base commune par assessment
- historique complet
- séparation claire entre résumé global et détails module
- compatible avec agrégations futures

---

## 11. Flux de données entre modules

### Flux déjà existants

- **Knowledge → Practical**
  - détection des domaines techniques du CV pour recommander des challenges
- **Knowledge → Skills**
  - filière, compétences détectées, top skills
- **Knowledge + Skills + Attitude + Habits → Intelligence**
  - agrégation de toutes les données dans la vue KASH globale
- **Intelligence → frontend dashboard**
  - tendances, SHAP, recommandations, insights carrière

### Données déjà exposées au niveau UI

- score global KASH
- score Knowledge
- score Attitude/Abilities
- score Skills
- informations de Habits via interviews
- feature importance Intelligence
- recommandations
- historiques d’assessments

---

## 12. Endroits où K/A/S/H sont déjà disponibles

### Frontend

- dashboard principal : `frontend/app/page.tsx`
- Knowledge deep-dive : `frontend/app/(dashboard)/knowledge/deep-dive/page.tsx`
- Skills deep-dive : `frontend/app/(dashboard)/skills/deep-dive/page.tsx`
- Attitude deep-dive : `frontend/app/(dashboard)/abilities/deep-dive/page.tsx`
- Intelligence insights : `frontend/app/(dashboard)/intelligence/insights/page.tsx`
- KASH journey runner : `frontend/app/(dashboard)/kash/start/page.tsx`

### Backend

- profiles par module (`/knowledge/profile`, `/abilities/profile`, `/skills/profile`, `/habits/...`, `/intelligence/profile`)
- historiques d’assessments
- tables spécialisées
- `KashProfile`

---

## 13. Système Intelligence

Le système Intelligence est le **point de convergence**.

### Il fournit déjà

- score global KASH
- carrière cible / carrière stage
- analyse des gaps
- SHAP feature importance
- historique des recommandations
- explications de carrière

### Ce que le Digital Twin peut réutiliser

- les assessments modulaires
- le profil agrégé `KashProfile`
- les explications SHAP
- les scoring weights par industrie
- les historiques et tendances

---

## 14. Système de recommandations

Le système de recommandations est déjà réparti entre plusieurs couches :

- Knowledge : suggestions de carrière et learning plan
- Skills : recommandations techniques, activité récente, progression
- Habits : points d’amélioration comportementale
- Intelligence : recommandations globales et carrière
- Practical : challenges adaptés au CV

**Conclusion** : les recommandations existent déjà sous plusieurs formes et peuvent alimenter un Digital Twin sans redéfinition totale.

---

## 15. Système SHAP

Le SHAP est déjà intégré dans la couche Intelligence.

### Ce qu’il donne

- importance des features
- contribution par assessment
- explications lisibles
- base value / contribution data

### Intérêt pour le Digital Twin

- explicabilité des décisions
- traçabilité du raisonnement
- support aux recommandations personnalisées

---

## 16. Tests existants

Le projet dispose déjà de plusieurs niveaux de tests :

### Tests API / intégration

- `tests/habits/test_habits_api_integration.py`
- tests Knowledge (`test_knowledge_cv.py`, `test_knowledge_webapp.py`)
- tests Skills (`test_scoring_pipeline.py`, `test_job_profile_service.py`, etc.)
- tests Intelligence / explainability (`test_explainability.py`, `test_predictive_model.py`)

### Scripts de validation

- `run_tests.py`
- `validate_simple.py`
- `validate_implementation.py`

### Résultats déjà générés

- `*_test_results.json`
- rapports HTML CV / scoring / knowledge

### Observations

- Les tests Habits confirment la persistance `UserAssessment` + `HabitsAssessment`
- Le backend est déjà structuré pour l’intégration de tests de non-régression

---

## 17. Docker Compose

### Fichier principal

- `docker/dev-compose.yml`

### Services

- `postgres` : PostgreSQL 15
- `pgadmin` : interface de gestion
- `api` : FastAPI en mode reload

### Points clés

- montage volume du code source
- montage logs/models/data
- variable `DATABASE_URL` pointant vers le conteneur postgres
- `uvicorn src.main:app --reload`

### Implication pour le Digital Twin

- l’architecture de dev est déjà compatible avec une extension du backend
- pas besoin de remplacer PostgreSQL ou FastAPI
- il faudra juste ajouter de nouveaux services si le Digital Twin devient un module distinct

---

## 18. Variables d’environnement

### Déjà présentes dans `.env.example`

- `APP_NAME`
- `APP_VERSION`
- `DEBUG`
- `DATABASE_URL`
- `DATABASE_POOL_SIZE`
- `DATABASE_MAX_OVERFLOW`
- `REDIS_URL`
- `SECRET_KEY`
- `ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_PRIVATE_KEY_ID`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_CLIENT_ID`
- `ESCO_API_URL`
- `GITHUB_API_URL`
- `CELERY_BROKER_URL`
- `CELERY_RESULT_BACKEND`
- `MODEL_STORAGE_PATH`
- `FEATURE_STORE_PATH`
- `LOG_LEVEL`
- `LOG_FORMAT`
- `PYTHONPATH`
- `GITHUB_ACCESS_TOKEN`
- `GITHUB_TEST_REPO`

### Variables runtime observées dans le backend

- `CORS_ALLOW_ORIGINS`
- `ALLOWED_ORIGINS`
- `CORS_ALLOW_CREDENTIALS`
- `TRUSTED_HOSTS`
- `ALLOWED_HOSTS`
- `ENABLE_TRACING`
- `ENABLE_METRICS`
- `OTEL_SERVICE_NAME`
- `OTEL_EXPORTER_ENDPOINT`

---

## 19. Dépendances Python

### Cœur backend

- `fastapi`
- `uvicorn`
- `sqlalchemy`
- `psycopg2-binary`
- `alembic`
- `pydantic`
- `pydantic-settings`
- `python-multipart`
- `httpx`
- `aiofiles`

### Auth / sécurité

- `python-jose`
- `PyJWT`
- `passlib[bcrypt]`
- `firebase-admin`

### ML / NLP

- `lightgbm`
- `shap`
- `scikit-learn`
- `imbalanced-learn`
- `pandas`
- `numpy`
- `nltk`
- `spacy`
- `librosa`
- `soundfile`
- `openai`
- `instructor`

### Async / jobs

- `celery`
- `kombu`

### Observabilité

- `opentelemetry-api`
- `opentelemetry-sdk`
- `opentelemetry-instrumentation-fastapi`
- `opentelemetry-exporter-otlp`

---

## 20. Dépendances frontend

### Core

- `next`
- `react`
- `react-dom`
- `typescript`

### UI / data

- `@tanstack/react-query`
- `axios`
- `clsx`
- `lucide-react`
- `recharts`

### Dev / build

- `tailwindcss`
- `postcss`
- `autoprefixer`
- `eslint`
- `eslint-config-next`
- `@types/node`
- `@types/react`
- `@types/react-dom`

---

## 21. Risques d’intégration pour le Digital Twin

### Risques techniques

- **Surcharge du modèle d’agrégation** si on ajoute trop de signaux sans normalisation
- **Désalignement des schémas** entre résultats modules et nouveaux objets Digital Twin
- **Données partielles** : certains utilisateurs n’ont pas forcément tous les modules complétés
- **Sessions expirées SQLAlchemy** si on réintroduit des accès à des objets commités
- **CORS / auth** à préserver pour ne pas casser le frontend existant

### Risques produit

- duplication d’une logique déjà présente dans Intelligence
- conflit entre un “Digital Twin” et le KASH Score existant
- confusion UX si les nouvelles vues ne s’alignent pas avec la hiérarchie actuelle

### Risques data

- certains profils n’ont que 1 ou 2 modules remplis
- les scores peuvent être sur des échelles différentes selon le module
- l’historique n’est pas uniformément riche sur tous les utilisateurs

---

## 22. Proposition d’architecture d’intégration

### Principe

Ne pas créer un second système parallèle. Ajouter le Digital Twin **au-dessus** de KASH.

### Couche proposée

1. **Ingestion KASH**
   - relire les assessments existants
   - agréger les signaux K/A/S/H

2. **Profil Digital Twin**
   - construire un objet métier user-centric
   - exposer un état courant + historique + trajectoires

3. **Moteur de simulation**
   - simuler évolution des compétences
   - projeter les impacts de formation / action
   - conserver la compatibilité avec Intelligence/SHAP

4. **API d’accès**
   - unifier sans supprimer les endpoints existants
   - réutiliser auth, DB, scoring, recommandations

5. **UI Digital Twin**
   - s’adosser aux dashboards existants
   - afficher projection, trajectoire, scénarios, alertes

### Réutilisation recommandée

- `UserAssessment` comme source canonique
- `KashProfile` comme base d’agrégation
- `IntelligenceAssessment` comme couche explicable
- endpoints de profile existants comme base d’API
- dashboard frontend comme point d’entrée UX

### Ce qu’il faut créer plus tard

- nouveaux modèles pour l’état du Digital Twin
- nouvelles projections/simulations
- nouvelles vues UX dédiées
- éventuellement un service d’orchestration Digital Twin

---

## 23. Données K/A/S/H déjà disponibles

### Knowledge

- CV analysé
- compétences extraites
- taxonomie ESCO/O*NET
- score de connaissance
- filière prédite
- gaps

### Attitude / Abilities

- score de session
- scores cognitifs par domaine
- question/réponse
- historique d’évaluation

### Skills

- langages détectés
- métriques de code
- skills techniques
- complexité de projet
- activité GitHub
- challenges pratiques

### Habits

- score composite
- clarity / relevance / engagement / confidence
- modalités texte/voix/face
- profil comportemental
- recommendations comportementales

### Intelligence

- score global KASH
- stage de carrière
- SHAP feature importance
- career path explanations
- skill gap analysis
- recommendation history

---

## 24. Données manquantes pour un vrai Digital Twin

- état temporel continu par utilisateur
- événements horodatés unifiés au niveau KASH
- scénarios de simulation “what-if”
- objectifs de progression utilisateur
- courbes de maturité par module
- notion de “digital state” corrélée aux actions de formation
- métriques de transition entre états
- historique multi-version des recommandations et décisions

---

## 25. Conclusion

KASH constitue déjà une base **très exploitable** pour un Digital Twin.

Les éléments les plus réutilisables sont :

- les endpoints de profile et d’assessment;
- les modèles `UserAssessment` + tables spécialisées;
- `KashProfile`;
- le moteur Intelligence / SHAP;
- les dashboards Next.js.

La stratégie recommandée est donc :

- **conserver KASH tel quel**;
- **ajouter une couche Digital Twin par-dessus**;
- **réutiliser les données, scores et profils existants**;
- **éviter toute réécriture des modules métiers**.

---

## READY FOR DIGITAL TWIN ARCHITECTURE

```text
READY FOR DIGITAL TWIN ARCHITECTURE
```
