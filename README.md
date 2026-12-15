# Médusa

Application web de gestion de la collection Médusa. Elle comprend un portail client, un espace représentant pour l’administration des comptes et des commandes, ainsi qu’une API dédiée.

## Fonctionnalités

- Inscription, connexion, réinitialisation du mot de passe et gestion du compte.
- Consultation de la collection client, de ses exemplaires et des commandes.
- Gestion des demandes d’inscription, des clients et des commandes dans l’espace représentant.
- Ajout de photos et personnalisation du nom des exemplaires de la collection.
- Suspension et suppression différée des comptes clients.

## Technologies

- Frontend : React, TypeScript, Vite et Vitest.
- API : NestJS, TypeScript et Jest.
- Données et stockage : Supabase.

## Prérequis

- Node.js 22 ou plus récent (requis par l’API).
- npm.
- Un projet Supabase configuré pour l’application.

## Installation

À la racine du dépôt :

```bash
npm ci
test -f .env || cp .env.example .env
```

Pour l’API, dans un second terminal :

```bash
cd api
npm ci
test -f .env || cp .env.example .env
```

Renseignez les variables des deux fichiers `.env` avant de démarrer l’application. Ne partagez pas ces fichiers : ils contiennent des secrets et sont ignorés par Git.

### Variables du frontend

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | URL de base de l’API. En local, utilisez `http://localhost:3000`. |
| `VITE_FUNNEL_CATALOGUE_URL` | URL du catalogue externe, si cette intégration est utilisée. |

### Variables de l’API

| Variable | Description |
| --- | --- |
| `SUPABASE_URL` | URL du projet Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé de service Supabase, à garder côté serveur. |
| `JWT_ACCESS_SECRET` | Secret utilisé pour signer les jetons d’accès. |
| `JWT_REFRESH_SECRET` | Secret utilisé pour signer les jetons de renouvellement. |
| `WEBHOOK_SECRET` | Secret qui protège le webhook d’import des exemplaires. |
| `PORT` | Port de l’API ; `3000` par défaut. |
| `CORS_ORIGINS` | Origines autorisées, séparées par des virgules (en local : `http://localhost:5173`). |
| `FRONTEND_BASE_URL` | URL publique du frontend, utilisée notamment dans les liens de réinitialisation du mot de passe. |
| `RESEND_API_KEY`, `MAIL_FROM` | Configuration de l’envoi des courriels transactionnels via Resend. |
| `PASSWORD_RESET_TTL_MINUTES`, `PASSWORD_RESET_COOLDOWN_SECONDS` | Durée de validité et délai entre les demandes de réinitialisation. |
| `ACCOUNT_DELETION_GRACE_DAYS`, `ACCOUNT_DELETION_PURGE_BATCH_SIZE` | Délai de suppression et taille des lots du traitement automatique. |

Les valeurs par défaut des deux dernières catégories sont indiquées dans `api/.env.example`.

## Base de données

La base utilise Supabase. Pour une nouvelle installation, appliquez `api/database/schema.sql` au projet. Pour une base existante, appliquez également les migrations nécessaires de `api/database/migrations/` avant de déployer le code correspondant. Vérifiez que le schéma appliqué correspond à celui attendu par l’API.

L’API utilise la clé de service Supabase côté serveur. Ne l’exposez jamais dans les variables `VITE_*` ni dans le code frontend.

## Démarrage en développement

Lancez l’API dans un terminal :

```bash
cd api
npm run start:dev
```

Lancez le frontend dans un autre terminal, depuis la racine :

```bash
npm run dev
```

Vite affiche l’adresse locale du frontend (généralement `http://localhost:5173`). En développement, `CORS_ORIGINS` doit autoriser cette origine et `VITE_API_BASE_URL` doit pointer vers l’API.

## Vérifications et compilation

Frontend, depuis la racine :

```bash
npm test
npm run build
```

API, depuis `api/` :

```bash
npm test
npm run test:e2e
npm run build
```

Les tests de couverture de l’API peuvent être lancés avec `npm run test:cov`.

## Organisation du dépôt

```text
src/                         Frontend React
api/src/                     API NestJS
api/database/schema.sql      Schéma Supabase de référence
api/database/migrations/     Migrations SQL
docs/                        Documentation du projet
```

La charte graphique du frontend est décrite dans [`docs/charte-graphique.md`](docs/charte-graphique.md).
