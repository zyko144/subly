# Ignite — appli de sport (phase 1)

PWA React + Vite, thème noir/orange néon. Données en localStorage (Supabase en phase suivante).

## Lancer
npm install
npm run dev            # http://localhost:5173
npm run build          # dist/ → Vercel
npm run build -- --mode single   # un seul fichier HTML (démo)

## Écrans
- Accueil : anneaux pas / calories / minutes, podomètre (accéléromètre), pas de la semaine, série
- Calendrier : grand mois, tap sur un jour → j'y suis allé / planifier / repos ; « Semaine type » remplit X semaines
- Séances : démarrer Push/Pull/Legs…, séries kg × reps, chrono de repos 90 s, records perso, historique
- Salle : enregistrer la position de la salle + rayon, détection GPS → popup « T'es arrivé à la salle » avec message proposé → calendrier (+ export .ics)
- Widgets : aperçus petits / moyen / grand (mois, année, anneaux, série)
- Profil : objectifs, autorisations, reset / démo

## Limites du web (→ phase native Capacitor)
- Pas : le web n'a pas accès au podomètre système → HealthKit / Health Connect en natif
- Géoloc : marche appli ouverte → géofence arrière-plan en natif
- Widgets écran d'accueil : WidgetKit (iOS) / App Widgets (Android) en natif
