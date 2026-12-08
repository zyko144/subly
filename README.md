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
pnpm --filter @subly/api db:deploy        # crée les tables (migration init incluse)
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
| POST | `/auth/password/forgot`, `/auth/password/reset` | Lien de réinitialisation par email (1 h, usage unique) |
| GET | `/auth/google` → `/auth/google/callback` | Connexion Google (OAuth, côté serveur) |
| PATCH | `/me/password`, `/me/email` | Changer de mot de passe / d'email |
| GET | `/billing/config` | Paiement configuré ou non |
| POST | `/billing/checkout` | `{ interval: "monthly" \| "yearly" }` → URL Stripe Checkout |
| POST | `/billing/portal` | URL du portail client Stripe (carte, factures, résiliation) |
| POST | `/webhooks/stripe` | Webhook Stripe, signature vérifiée sur le body brut |
| GET | `/subscriptions/:id/price-history` | Historique des prix (Premium) |
| GET | `/export/subscriptions.csv` | Export CSV (Premium) |

Erreurs : `{ "error": { "code", "message", "details?" } }`.

## Vrais abonnements : banque et Spotify

- **Banque (Enable Banking, open banking DSP2, lecture seule)** : `src/sync/detect.ts` repère les abonnements dans les prélèvements (services connus reconnus par leur libellé, autres marchands seulement avec 3 prélèvements réguliers de moins de 150 €), `src/sync/apply.ts` les fusionne avec la liste de l'utilisateur : montant, cycle et prochaine date réels, badge « Vérifié », création des nouveaux, et passage en « Résilié » (avec notif) quand le prélèvement attendu n'arrive pas après un délai de grâce (10 jours pour du mensuel).
- **Spotify** : le champ `product` du profil (`user-read-private`) indique Premium ou gratuit ; gratuit = abonnement résilié.
- Synchro : au retour de la banque, puis chaque jour (cron Vercel ou worker), et à la demande.
- Résilier un service se fait sur son site (aucun service n'expose de résiliation par API) : l'appli ouvre la page de résiliation, puis la synchro confirme d'elle-même.
- Enable Banking est gratuit en mode « restreint » (uniquement les comptes que tu relies toi-même dans leur console) ; l'ouvrir à tous les utilisateurs demande un contrat avec eux.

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

## Mise en production

Architecture conseillée : **Vercel** (front) → réécrit `/api/*` vers **Railway** (API + worker) → **Neon** ou **Supabase** (Postgres). Le navigateur ne parle qu'au domaine du front, donc les cookies de session restent « first-party » et il n'y a pas de CORS à gérer.

1. **Base** : crée une base Postgres (Neon ou Supabase), copie l'URL de connexion (`?sslmode=require`).
2. **Railway** : nouveau projet depuis le repo GitHub, deux services avec le même `Dockerfile` :
   - `api` → config `railway/api.json` (applique les migrations au démarrage, healthcheck `/health`), génère un domaine public ;
   - `worker` → config `railway/worker.json` (1 seule instance suffit, plusieurs ne posent pas de problème).
   Variables pour les deux : celles de `apps/api/.env.example`, avec `NODE_ENV=production`, `APP_URL=https://ton-domaine.fr` et `WEB_ORIGIN=https://ton-domaine.fr`.
3. **Vercel** : importe le repo, *Root Directory* = `apps/web`. Dans `apps/web/vercel.json`, remplace `REMPLACER-PAR-URL-API.up.railway.app` par le domaine Railway de l'API. Ajoute ton domaine.
4. **Stripe** : endpoint webhook `https://ton-domaine.fr/api/v1/webhooks/stripe` (voir plus haut). **Google** : redirect URI `https://ton-domaine.fr/api/v1/auth/google/callback`. **Resend** : vérifie ton domaine d'envoi.
5. **Sentry** (optionnel) : `SENTRY_DSN` côté Railway, `VITE_SENTRY_DSN` côté Vercel.
6. **Sauvegardes** : active les sauvegardes automatiques de la base (Neon : point-in-time restore ; Supabase : backups quotidiens du plan Pro).

## Avant le lancement

- Remplir `apps/web/src/legal/company.ts` (éditeur, SIRET, adresse, médiateur, hébergeurs) : les champs manquants apparaissent surlignés dans l'appli. Faire relire les CGV et la politique de confidentialité, ce sont des modèles.
- Vérifier les prix estimés du catalogue (`prisma/seed.ts`) : seuls 6 services populaires ont été vérifiés.
- Remplacer les logos (favicons Google) par des logos hébergés chez toi si tu veux une meilleure qualité.
