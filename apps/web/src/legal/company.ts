/**
 * Publisher details used by the legal pages. FILL IN BEFORE LAUNCH.
 * Every value still between brackets shows as a highlighted placeholder in the app.
 */
export const company = {
  appName: "Subly",
  publisherName: "[Nom et prénom, ou raison sociale]",
  legalForm: "[Entrepreneur individuel (micro-entreprise) / SAS / …]",
  siret: "[SIRET]",
  vatNumber: "[N° TVA intracommunautaire, ou « TVA non applicable, art. 293 B du CGI »]",
  address: "[Adresse postale]",
  email: "[contact@votre-domaine.fr]",
  publicationDirector: "[Nom du directeur de la publication]",
  mediator: "[Nom et site du médiateur de la consommation choisi]",
  priceMonthly: "2,99 € TTC par mois",
  priceYearly: "19,99 € TTC par an",
  freeLimit: 8,
  lastUpdate: "8 décembre 2026",
  hosts: [
    { role: "Site web", name: "Vercel Inc.", address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis" },
    { role: "API et base de données", name: "[Railway Corp. / Neon Inc. / Supabase Inc. — selon votre choix]", address: "[Adresse de l'hébergeur]" },
  ],
} as const;
