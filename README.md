# Grind — appli de sport

PWA React + Vite, style Liquid Glass noir et orange. Données en localStorage pour l'instant.

## Lancer
npm install
npm run dev
npm run build                     # dist/ → Vercel
npm run build -- --mode single    # un seul fichier HTML (démo)

## Parcours
- Tutoriel (3 écrans) puis questionnaire : prénom, sexe, âge, taille, poids + objectif, but, niveau, fréquence et durée, jours
- Plan calculé : calories (Mifflin-St Jeor), macros, eau, pas, programme de la semaine appliqué au planning

## Onglets
- Accueil : cercle de pas (un tour de couleur en plus à chaque objectif dépassé), séance du jour, eau, nutrition, semaine
- Muscu : Séance (charges reprises de la dernière fois, chrono de repos) · Programme · Exercices · Historique
- Planning : calendrier, séance faite / prévue / repos, semaine type
- Progrès : Poids (courbe + objectif) · Stats · Records (max estimé) · Succès · Widgets
- Profil : Mes infos (recalcul du plan) · Ma salle (détection GPS) · Réglages

## Limites du web (→ version native Capacitor)
Pas du système (HealthKit / Health Connect), géofence en arrière-plan, vrais widgets d'écran d'accueil.
