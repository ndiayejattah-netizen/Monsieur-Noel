# 🤖 Monsieur Noël — Assistant Administratif & Social

Chatbot d'assistance administrative pour les demandeurs d'asile, réfugiés, étudiants étrangers et personnes précaires en France.

## Fonctionnalités

- 💬 Chat en streaming avec l'IA (Monsieur Noël)
- 🌍 Multilingue : Français, English, العربية, Pular/Peul, Wolof
- 📷 Upload de photos de courriers pour aide à la compréhension
- 🗂️ Panel admin pour uploader des documents de formation
- 📝 Historique des conversations
- 🔐 Authentification (Better Auth)

## Stack technique

- **Runtime** : Bun
- **Backend** : Hono (API REST + streaming)
- **Frontend** : React + Vite + TailwindCSS
- **Base de données** : Turso (SQLite edge)
- **ORM** : Drizzle
- **IA** : Compatible OpenAI / OpenRouter via AI Gateway
- **Stockage** : S3 compatible (photos de courriers)

## Installation

### 1. Cloner le repo

```bash
git clone https://github.com/VOTRE_USERNAME/monsieur-noel.git
cd monsieur-noel
```

### 2. Installer les dépendances

```bash
bun install
```

### 3. Configurer les variables d'environnement

```bash
cp .env.template .env
```

Remplir le fichier `.env` avec vos clés (voir section Variables d'environnement).

### 4. Lancer les migrations de base de données

```bash
cd packages/web && bun run db:migrate
```

### 5. Lancer en développement

```bash
bun run dev
```

L'application sera disponible sur `http://localhost:4200`

## Production

### Build

```bash
cd packages/web && NODE_ENV=production bun run build
```

### Démarrer le serveur

```bash
PORT=4200 NODE_ENV=production bun --env-file=.env packages/web/src/server.ts
```

## Variables d'environnement

Copier `.env.template` vers `.env` et remplir :

| Variable | Description |
|---|---|
| `NODE_ENV` | `development` ou `production` |
| `WEBSITE_URL` | URL publique de l'app |
| `BETTER_AUTH_SECRET` | Clé secrète pour l'authentification |
| `DATABASE_URL` | URL Turso (ex: `libsql://xxx.turso.io`) |
| `DATABASE_AUTH_TOKEN` | Token d'auth Turso |
| `AI_GATEWAY_BASE_URL` | URL de votre gateway IA (OpenRouter, OpenAI…) |
| `AI_GATEWAY_API_KEY` | Clé API de la gateway IA |
| `S3_ENDPOINT` | Endpoint S3 compatible |
| `S3_BUCKET` | Nom du bucket S3 |
| `S3_ACCESS_KEY_ID` | Access key S3 |
| `S3_SECRET_ACCESS_KEY` | Secret key S3 |

## Structure du projet

```
monsieur-noel/
├── packages/
│   └── web/
│       ├── src/
│       │   ├── api/          # Backend Hono (routes, agent IA)
│       │   ├── web/          # Frontend React
│       │   └── server.ts     # Point d'entrée serveur
│       └── public/           # Assets statiques
├── .env.template             # Modèle de configuration
└── README.md
```

## Langues supportées

| Code | Langue |
|---|---|
| `fr` | Français |
| `en` | English |
| `ar` | العربية (Arabe) |
| `ff` | Pular / Peul |
| `wo` | Wolof |

## Licence

Projet à vocation sociale — usage libre pour associations et structures d'accueil.
