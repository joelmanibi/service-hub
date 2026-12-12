# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Vue d'ensemble

ServiceHub est un monorepo (documentation et commentaires en français) composé de trois applications indépendantes, chacune avec son propre `package.json` (pas de workspace racine : lancer `npm` depuis le sous-dossier concerné) :

| App | Dossier | Stack | Port par défaut |
|---|---|---|---|
| API backend | `backend/` | Node/Express, Sequelize, MySQL | 3000 en dev (`PORT`), 3005 en prod |
| Interface admin | `servicehub-frontend/` | Next.js 16, React 19, TypeScript, axios, react-hook-form + zod | 3000 |
| Catalogue public | `service-hub-public/` | Next.js 16, React 19, TypeScript | 3001 |

En production les trois tournent sous PM2 (`ecosystem.config.js`, non versionné) derrière un reverse proxy. Voir [DEPLOIEMENT.md](DEPLOIEMENT.md) (installation initiale) et [MISE_A_JOUR.md](MISE_A_JOUR.md) (mise à jour : sauvegarde `mysqldump` → `git pull` → `npm run migrate` → build → `pm2 reload`).

Aucun test ni linter n'est configuré côté backend. Les deux frontends ont `npm run lint` (ESLint), sans tests.

## Commandes

Backend (`cd backend`) :
```bash
npm run dev               # nodemon server.js
npm start                 # production
npm run migrate           # applique les migrations en attente
npm run migrate:undo      # annule la dernière migration
npm run migrate:status
npx sequelize-cli db:seed --seed <fichier>.js   # un seeder précis
```
Ne jamais lancer `db:seed:all` en production : les seeders ne sont pas idempotents (doublons). Health check : `GET /api/v1/health`. Les variables d'environnement (voir `backend/src/config/env.js`, seule source de lecture de `process.env`) se placent dans `backend/.env`.

Frontends (`cd servicehub-frontend` ou `cd service-hub-public`) :
```bash
npm run dev      # admin sur :3000, public sur :3001
npm run build    # `next build --webpack` (webpack forcé, pas Turbopack)
npm run lint
```
L'admin lit `NEXT_PUBLIC_API_URL` (défaut `http://localhost:3000/api/v1` — en dev local, démarrer le backend sur un autre port ou définir cette variable pour éviter le conflit avec l'admin sur :3000).

**Important Next.js** : `servicehub-frontend/AGENTS.md` et `service-hub-public/AGENTS.md` (importés par leurs `CLAUDE.md`) avertissent que cette version de Next.js a des changements cassants par rapport aux connaissances d'entraînement — lire les guides dans `node_modules/next/dist/docs/` avant d'écrire du code Next.

## Architecture backend

- `server.js` : authentifie la connexion Sequelize puis démarre Express. `src/app.js` : helmet, CORS, morgan→winston, JSON limité à 2 Mo (imports Excel volumineux), sert `/uploads` statiquement (avec `Cross-Origin-Resource-Policy: cross-origin`), monte le routeur sous `API_PREFIX` (`/api/v1`). `trust proxy` est limité à loopback (Nginx local) pour que `req.ip` soit l'IP réelle.
- **Modules** dans `src/modules/<nom>/` (auth, users, catalog, instance, dashboard, settings, public, integration, apikey, escalation), chacun avec `routes.js` / `controller.js` / `service.js` / `model.js` / `validator.js` (Joi). Controller = HTTP uniquement, service = logique métier. Chaque module doit être monté à la main dans `src/routes/index.js`.
- **Chargement des modèles** : `src/database/index.js` scanne `modules/*/model.js` ; chaque fichier exporte `(sequelize, DataTypes) => Model | { Model1, Model2 }`. Les associations se déclarent dans une méthode statique `associate(db)` appelée après le chargement de tous les modules (relations inter-modules). Un module peut exposer plusieurs modèles (ex. `catalog`).
- **Pas de `model:generate`** : les modèles sont écrits à la main ; le schéma est géré uniquement par les migrations horodatées dans `src/database/migrations/` (pas de `sync()`). Toute évolution de schéma = nouvelle migration (plusieurs migrations renomment/refactorent des tables, ex. `current_states` → `statut_instances`).
- **Middlewares** (`src/middlewares/`) : `auth` (`authGuard`, JWT → `req.user`), `authorize(['ADMIN', ...])` (à monter après `authGuard`), `validate` (Joi), `apiKeyGuard` (clé d'API pour `/integration`), `errorHandler`/`notFound`. Utilitaires partagés : `ApiError`, `ApiResponse`, `asyncHandler` dans `src/shared/`.
- **Trois modes d'authentification distincts** :
  1. Utilisateurs admin/public : connexion par **code OTP envoyé par email** (SMTP obligatoire, sinon personne ne peut se connecter), puis JWT access + refresh token. Rôles dont `ADMIN`. Soft delete sur les utilisateurs.
  2. Routes `/public/*` : lecture publique du catalogue.
  3. `/integration/*` : API lecture seule pour applications tierces, par clé d'API (`Authorization: Bearer` ou `X-API-Key`), stockée en empreinte SHA-256 dans `api_keys` ; une copie chiffrée AES-256-GCM (`API_KEY_ENCRYPTION_SECRET`) permet au propriétaire/ADMIN de la ré-afficher (journalisé). Les clés sont demandées via `api-key-requests` puis approuvées par un ADMIN. Documentation détaillée dans `backend/README.md`.
- Domaine : `Service` (catalogue) → `Instance` (déploiement d'un service chez un `Client`, rattachée à un POD, des environnements, hébergements, réseaux, composants/inventaires avec IP et nom de serveur, niveaux de support). Le README backend décrit encore l'ossature d'origine ; le code des modules est, lui, implémenté.

## Architecture frontends

- **Admin** (`servicehub-frontend/`, App Router) : groupes de routes `app/(auth)` (connexion OTP) et `app/(app)` (pages protégées). Un fichier `services/<ressource>.service.ts` par ressource backend, tous basés sur l'instance axios `lib/axios.ts` (ajoute le Bearer depuis `lib/session.ts` ; le rafraîchissement automatique du token sur 401 est un TODO non implémenté). Les uploads (`/uploads/...`) sont servis à la racine du backend, hors préfixe API : utiliser `API_ORIGIN` de `lib/axios.ts`. Import/export Excel et CSV dans `lib/excel.ts`, `lib/csv.ts`, `lib/exportCsv.ts`. UI basée sur Boosted (Bootstrap Orange) + bootstrap-icons + Sass.
- **Public** (`service-hub-public/`) : consultation du catalogue, des instances, page `/documentation` (doc de l'API d'intégration) et `/mes-cles-api` (demande/affichage de clés). Les jetons de session sont stockés dans des **cookies httpOnly** (`sh_access`, `sh_refresh`, voir `lib/session.ts`) et uniquement lus côté serveur Next (Server Components / Server Actions dans `app/_actions`, appels backend via `lib/publicApi.ts` / `lib/apiKeysApi.ts`) ; ne jamais exposer ces jetons au JS navigateur. Mêmes comptes que l'admin.
