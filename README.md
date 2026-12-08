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
pnpm --filter @subly/api vapid >> apps/api/.env   # clés Web Push (une seule fois)
pnpm dev                                  # API :4000 + web :5173
pnpm --filter @subly/api worker           # (autre terminal) worker des rappels
```

Ouvre http://localhost:5173. En dev, Vite proxifie `/api` vers l'API, donc les cookies httpOnly marchent sans config CORS.

## Scripts

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | API et front en mode watch |
| `pnpm build` | Bundle API (`apps/api/dist`) + build front (`apps/web/dist`) |
| `pnpm typecheck` | Vérifie les types des 3 packages |
| `pnpm --filter @subly/api test` | Tests unitaires de la logique des rappels |
| `pnpm --filter @subly/api worker` | Worker des rappels en dev (`start:worker` en prod) |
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

| GET | `/push/public-key` | Clé VAPID publique (ou `enabled: false`) |
| POST / DELETE | `/push/subscribe` | Enregistre / retire cet appareil |
| POST | `/push/test` | Notification de test sur tous les appareils |
| GET | `/billing/config` | Paiement configuré ou non |
| POST | `/billing/checkout` | `{ interval: "monthly" \| "yearly" }` → URL Stripe Checkout |
| POST | `/billing/portal` | URL du portail client Stripe (carte, factures, résiliation) |
| POST | `/webhooks/stripe` | Webhook Stripe, signature vérifiée sur le body brut |
| GET | `/subscriptions/:id/price-history` | Historique des prix (Premium) |
| GET | `/export/subscriptions.csv` | Export CSV (Premium) |

Erreurs : `{ "error": { "code", "message", "details?" } }`.

## Rappels (phase 2)

Le worker (`src/worker.ts`) tourne au démarrage puis à chaque heure pile. À chaque passage, pour chaque utilisateur :

1. les dates de prélèvement passées avancent au cycle suivant (le jour d'origine est gardé) ;
2. si l'heure locale de l'utilisateur est entre 9 h et 21 h, il envoie les rappels dus : prélèvement dans la fenêtre choisie (0, 1, 3 ou 7 jours) et fin d'essai (au moins 2 jours avant) ;
3. chaque rappel est d'abord inscrit dans `reminders_sent` (clé primaire), donc jamais envoyé deux fois, même avec plusieurs workers.

Canaux : push sur tous les appareils de l'utilisateur (les abonnements push expirés sont supprimés) et email via Resend pour les comptes Premium. Sans `RESEND_API_KEY`, les emails sont seulement écrits dans les logs ; sans clés VAPID, le push est désactivé et l'appli l'indique.

Sur iPhone, le push web ne marche que si Subly est ajouté à l'écran d'accueil (iOS 16.4+).

En prod : lancer l'API (`start`) et le worker (`start:worker`) comme deux services séparés, avec les mêmes variables d'environnement.

## Choix techniques

- Montants en centimes (entiers) + code devise ISO, jamais de float.
- `billing_day` garde le jour d'origine : un abonnement du 31 passe au 28/30 les mois courts puis revient au 31 (`advanceBillingDate` dans `packages/shared`).
- Taux de change BCE via api.frankfurter.app, cache 24 h, taux de secours si l'API ne répond pas.
- Prix du catalogue (`prisma/seed.ts`) : indicatifs, à vérifier, pré-remplis à l'onboarding.
- Logos : favicons Google à partir du domaine du service, initiale colorée en secours.

## Premium avec Stripe (phase 3)

1. Dans Stripe (mode test), crée un produit « Subly Premium » avec deux prix récurrents : 2,99 €/mois et 19,99 €/an. Copie les deux `price_…` dans `STRIPE_PRICE_MONTHLY` et `STRIPE_PRICE_YEARLY`, et ta clé secrète dans `STRIPE_SECRET_KEY`.
2. Active le portail client (Settings → Billing → Customer portal) : changement de formule, carte, factures, résiliation.
3. En local : `stripe listen --forward-to localhost:4000/api/v1/webhooks/stripe`, puis copie le `whsec_…` affiché dans `STRIPE_WEBHOOK_SECRET`. En prod : ajoute un endpoint webhook avec les événements `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
4. Carte de test : `4242 4242 4242 4242`, n'importe quelle date future et n'importe quel CVC.

`users.plan` est uniquement piloté par le webhook (jamais par le retour du navigateur) : `active`, `trialing` et `past_due` donnent Premium, tout autre statut repasse en gratuit. Une résiliation garde Premium jusqu'à la fin de la période payée (`premium_until`). Repassé en gratuit, l'utilisateur garde tous ses abonnements mais ne peut plus en ajouter au-delà de 8.

Les prix affichés sur la page Premium sont dans `apps/web/src/pages/Premium.tsx` : garde-les alignés avec tes prix Stripe.
