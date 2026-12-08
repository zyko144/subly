# Subly

PWA de suivi d'abonnements (FR / EN). Monorepo pnpm :

```
apps/api        Express + Prisma (client sans moteur Rust, adapter pg)
apps/web        React + Vite + Tailwind + PWA
packages/shared Schémas Zod, types et calculs partagés (cycles, dates)
```

## Démarrer en local

Prérequis : Node 20+, pnpm 10, Docker.

```bash
pnpm install
docker compose up -d                      # Postgres sur le port 5432
cp apps/api/.env.example apps/api/.env    # puis changer les deux JWT_*_SECRET
pnpm db:migrate --name init               # crée les tables
pnpm db:seed                              # 40 services du catalogue
pnpm dev                                  # API :4000 + web :5173
```

Ouvre http://localhost:5173. En dev, Vite proxifie `/api` vers l'API, donc les cookies httpOnly marchent sans config CORS.

## Scripts

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | API et front en mode watch |
| `pnpm build` | Bundle API (`apps/api/dist`) + build front (`apps/web/dist`) |
| `pnpm typecheck` | Vérifie les types des 3 packages |
| `pnpm db:migrate` | Nouvelle migration Prisma |
| `pnpm db:seed` | (Re)remplit le catalogue, sans doublons |

## API (`/api/v1`)

| Méthode | Route | Note |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Pose les cookies `subly_at` (15 min) et `subly_rt` (30 j) |
| POST | `/auth/refresh`, `/auth/logout` | Refresh token à usage unique, stocké hashé |
| GET / PATCH / DELETE | `/me` | DELETE = suppression du compte (RGPD) |
| GET | `/catalog?q=` · `/catalog?popular=1` | Recherche, ou services de la grille d'onboarding |
| GET / POST | `/subscriptions` | POST bloqué à 8 abonnements en offre gratuite |
| POST | `/subscriptions/bulk` | Ajout groupé (onboarding), tout ou rien |
| GET / PATCH / DELETE | `/subscriptions/:id` | Un changement de prix est loggé dans `price_history` |
| GET | `/stats/summary?days=30` | Totaux convertis dans la devise de l'utilisateur |
| GET | `/stats/history?months=6` | Coût mensuel fin de mois, d'après la date d'ajout et l'historique des prix |

Erreurs : `{ "error": { "code", "message", "details?" } }`.

## Choix techniques

- Montants en centimes (entiers) + code devise ISO, jamais de float.
- `billing_day` garde le jour d'origine : un abonnement du 31 passe au 28/30 les mois courts puis revient au 31 (`advanceBillingDate` dans `packages/shared`).
- Taux de change BCE via api.frankfurter.app, cache 24 h, taux de secours si l'API ne répond pas.
- Prix du catalogue (`prisma/seed.ts`) : indicatifs, à vérifier, pré-remplis à l'onboarding.
- Logos : favicons Google à partir du domaine du service, initiale colorée en secours.

## Prochaine phase

Rappels : worker quotidien (pg-boss), Web Push (VAPID) et emails (Resend), avance automatique de `next_billing_date` après chaque prélèvement, alerte fin d'essai.
