![HSE Command Center](docs/assets/banner.svg)

# Industrial HSE Management Platform

Plateforme de suivi **Hygiène, Sécurité et Environnement** développée dans le cadre d'un projet de fin d'année et d'un contexte industriel Jorf Lasfar / JFC2. Elle relie inspections, incidents, non-conformités, actions correctives et indicateurs dans un même parcours.

**React · TypeScript · Node.js · Express · MySQL · JWT · RBAC**

## Périmètre fonctionnel

| Domaine | Fonctions présentes dans le code |
|---|---|
| Inspections | Préparation, démarrage, réponses, pièces jointes et clôture |
| Checklists | Catégories, questions, options, publication et archivage |
| Incidents | Déclaration, niveaux de risque, changements de statut et clôture |
| Non-conformités | Suivi, sévérité et procédure de fermeture |
| Actions correctives | Affectation, progression, vérification et statut |
| Pilotage | Tableau de bord, matrice de risque, rapports et notifications |
| Administration | Utilisateurs, rôles, autorisations et paramètres |

## Architecture

~~~mermaid
flowchart LR
  U[Utilisateur] --> F[React / TypeScript / Vite]
  F --> API[API Express / TypeScript]
  API --> AUTH[JWT et contrôle des rôles]
  API --> S[Services métier et validation Zod]
  S --> DB[(MySQL)]
  S --> E[Pièces justificatives locales]
~~~

L'API expose ses routes sous **/api/v1**. La configuration est validée au démarrage ; l'authentification distingue les jetons d'accès et de renouvellement. Le backend contrôle les autorisations et les fichiers importés.

## Installation locale

Prérequis : Node.js compatible avec les versions des dépendances, npm et MySQL. Utiliser les fichiers package-lock.json pour des installations reproductibles.

~~~bash
git clone https://github.com/zakariaeshabi/industrial-hse-management-platform.git
cd industrial-hse-management-platform
cd backend
npm ci
~~~

1. Copier backend/.env.example en backend/.env et définir les accès MySQL ainsi qu'un JWT_ACCESS_SECRET aléatoire d'au moins 32 caractères.
2. Créer la base avec [database/schema.sql](database/schema.sql). La migration complémentaire [database/migration_2026_08_settings.sql](database/migration_2026_08_settings.sql) concerne les installations antérieures.
3. Définir un SEED_ADMIN_PASSWORD personnel avant d'utiliser **npm run seed** dans backend. Utiliser une base de démonstration, jamais des données industrielles réelles pour un essai.
4. Copier frontend/.env.example en frontend/.env si l'adresse API doit être adaptée.

Dans deux terminaux distincts :

~~~bash
cd backend
npm run dev
~~~

~~~bash
cd frontend
npm ci
npm run dev
~~~

L'interface utilise par défaut **http://localhost:5173** et l'API **http://localhost:5000/api/v1**. La route de santé se trouve sous **/api/v1/health**.

## Structure

~~~text
backend/src/routes/         Routes HTTP
backend/src/controllers/    Adaptation requêtes/réponses
backend/src/services/       Règles métier
backend/src/middlewares/    Authentification, autorisation, fichiers, erreurs
backend/src/validators/     Schémas Zod
frontend/src/pages/         Écrans métier
frontend/src/services/      Clients de l'API
database/                   Schéma et migration SQL
~~~

## Vérification

~~~bash
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run lint
npm --prefix frontend run build
~~~

Ces contrôles portent sur le typage, la compilation et le lint. La validation des parcours métier et des droits demande une instance MySQL configurée et plusieurs rôles de test. Les logos présents dans les sources identifient le contexte pédagogique ; ils ne constituent pas une certification ou une approbation du produit.

## Sécurité et contribution

Consulter [SECURITY.md](SECURITY.md) pour la configuration locale et les signalements. Pour proposer une modification, ouvrir une branche avec une description du problème, les changements et les vérifications effectuées. Utiliser uniquement des données fictives dans les exemples et captures.

## Autres projets

[SmartRecruit IA](https://github.com/zakariaeshabi/SmartRecruitIA) · [SmartParking Android](https://github.com/zakariaeshabi/SmartParking-project) · [API SmartParking](https://github.com/zakariaeshabi/smartparking-backend) · [Med-RDV](https://github.com/zakariaeshabi/Med-RDV) · [EMSI Connect](https://github.com/zakariaeshabi/EMSI_Connect_Supabase) · [Prototype Flutter](https://github.com/zakariaeshabi/Trying_flutter)
