import { company as c } from "./company";

export interface LegalSection {
  title: string;
  paragraphs: string[];
}
export interface LegalDoc {
  title: string;
  sections: LegalSection[];
}

/*
 * Templates for a French consumer app sold by subscription. They are a starting point, not legal advice:
 * have them reviewed (and complete company.ts) before launch.
 */
export const legalDocs: Record<"mentions" | "cgv" | "confidentialite", LegalDoc> = {
  mentions: {
    title: "Mentions légales",
    sections: [
      {
        title: "Éditeur",
        paragraphs: [
          `${c.appName} est édité par ${c.publisherName}, ${c.legalForm}.`,
          `SIRET : ${c.siret}. ${c.vatNumber}.`,
          `Adresse : ${c.address}. Contact : ${c.email}.`,
          `Directeur de la publication : ${c.publicationDirector}.`,
        ],
      },
      {
        title: "Hébergement",
        paragraphs: c.hosts.map((h) => `${h.role} : ${h.name}, ${h.address}.`),
      },
      {
        title: "Propriété intellectuelle",
        paragraphs: [
          `Le nom ${c.appName}, son logo, son interface et son code sont protégés. Toute reproduction sans autorisation est interdite.`,
          "Les noms et logos des services affichés dans l'application (Netflix, Spotify, etc.) appartiennent à leurs titulaires respectifs. Ils servent uniquement à identifier les abonnements de l'utilisateur ; ces services ne sont ni partenaires ni affiliés.",
        ],
      },
    ],
  },

  cgv: {
    title: "Conditions générales d'utilisation et de vente",
    sections: [
      {
        title: "1. Objet",
        paragraphs: [
          `Les présentes conditions régissent l'utilisation de ${c.appName}, application qui permet de recenser ses abonnements, d'en suivre le coût et de recevoir des rappels avant les prélèvements, ainsi que la souscription à l'offre Premium. Elles sont acceptées lors de la création du compte et, pour Premium, lors du paiement.`,
        ],
      },
      {
        title: "2. Compte",
        paragraphs: [
          "La création d'un compte est gratuite et réservée aux personnes majeures. L'utilisateur garantit l'exactitude de son adresse email et garde ses identifiants confidentiels.",
          "Il peut supprimer son compte à tout moment depuis Réglages ; toutes ses données sont alors effacées, sous réserve des obligations légales de conservation (factures).",
        ],
      },
      {
        title: "3. Offre gratuite et offre Premium",
        paragraphs: [
          `L'offre gratuite permet de suivre jusqu'à ${c.freeLimit} abonnements avec des rappels par notification.`,
          "L'offre Premium ajoute : abonnements illimités, rappels par email, historique des prix et export CSV.",
          `Prix : ${c.priceMonthly} ou ${c.priceYearly}. Les prix affichés lors du paiement font foi.`,
        ],
      },
      {
        title: "4. Paiement, durée et renouvellement",
        paragraphs: [
          "Le paiement est traité par Stripe. L'éditeur n'a jamais accès aux numéros de carte.",
          "L'abonnement Premium est conclu pour un mois ou un an, selon la formule choisie, et se renouvelle automatiquement pour la même durée jusqu'à résiliation.",
          "L'utilisateur peut résilier à tout moment depuis Réglages → Mon abonnement Premium → Gérer mon abonnement. La résiliation prend effet à la fin de la période en cours, déjà payée ; aucun remboursement au prorata n'est dû, sauf dans le cas prévu à l'article 5.",
        ],
      },
      {
        title: "5. Droit de rétractation",
        paragraphs: [
          "Conformément au Code de la consommation, l'utilisateur consommateur dispose d'un délai de 14 jours à compter de la souscription pour se rétracter, sans avoir à se justifier, en écrivant à " + c.email + ".",
          "En souscrivant, l'utilisateur demande que Premium soit accessible immédiatement. S'il se rétracte ensuite, il est remboursé dans les 14 jours, déduction faite d'un montant proportionnel à la période pendant laquelle il a bénéficié du service.",
        ],
      },
      {
        title: "6. Rôle de l'application",
        paragraphs: [
          `${c.appName} est un outil d'aide : les montants et dates sont saisis par l'utilisateur et les prix du catalogue sont indicatifs. L'application n'effectue aucun paiement ni aucune résiliation auprès des services suivis.`,
          "L'éditeur fait ses meilleurs efforts pour envoyer les rappels à temps, mais ne garantit pas leur réception (téléphone éteint, notifications désactivées, filtre anti-spam). Il ne peut être tenu responsable d'un prélèvement effectué par un service tiers.",
        ],
      },
      {
        title: "7. Disponibilité et évolution",
        paragraphs: [
          "Le service est accessible 24 h/24, sauf maintenance ou incident. L'éditeur peut faire évoluer les fonctionnalités ; toute hausse de prix de Premium est annoncée au moins 30 jours avant de s'appliquer, avec la possibilité de résilier.",
        ],
      },
      {
        title: "8. Réclamations et médiation",
        paragraphs: [
          `Toute réclamation peut être adressée à ${c.email}. En cas de litige non résolu, le consommateur peut recourir gratuitement au médiateur de la consommation : ${c.mediator}.`,
          "Plateforme européenne de règlement en ligne des litiges : https://ec.europa.eu/consumers/odr",
        ],
      },
      {
        title: "9. Droit applicable",
        paragraphs: ["Les présentes conditions sont soumises au droit français. Dernière mise à jour : " + c.lastUpdate + "."],
      },
    ],
  },

  confidentialite: {
    title: "Politique de confidentialité",
    sections: [
      {
        title: "Responsable du traitement",
        paragraphs: [`${c.publisherName}, ${c.address}. Contact pour toute question sur vos données : ${c.email}.`],
      },
      {
        title: "Données collectées et finalités",
        paragraphs: [
          "Compte : adresse email, mot de passe (stocké chiffré, jamais lisible), langue, devise, fuseau horaire. Finalité : vous identifier et vous envoyer les rappels à la bonne heure.",
          "Abonnements : les informations que vous saisissez (nom du service, montant, dates, notes). Finalité : calculer vos dépenses et vous prévenir avant les prélèvements.",
          "Notifications : l'adresse technique d'envoi fournie par votre navigateur pour chaque appareil où vous activez les notifications.",
          "Paiement (Premium) : géré par Stripe, qui collecte vos données de carte. Nous recevons uniquement le statut de l'abonnement et sa date de fin.",
          "Connexion avec Google (si vous la choisissez) : votre adresse email et l'identifiant de votre compte Google.",
        ],
      },
      {
        title: "Base légale",
        paragraphs: [
          "Ces traitements sont nécessaires à l'exécution du contrat qui nous lie (fourniture du service). La conservation des factures repose sur une obligation légale.",
        ],
      },
      {
        title: "Durée de conservation",
        paragraphs: [
          "Vos données sont conservées tant que votre compte existe et supprimées dès que vous le supprimez. Les factures sont conservées 10 ans (obligation comptable). Un compte inactif depuis 3 ans peut être supprimé après un email d'avertissement.",
        ],
      },
      {
        title: "Destinataires et sous-traitants",
        paragraphs: [
          "Vos données ne sont jamais vendues ni utilisées pour de la publicité. Elles sont traitées uniquement par nos prestataires techniques : hébergeurs (voir Mentions légales), Stripe (paiement), Resend (envoi des emails), Google (si vous l'utilisez pour vous connecter), Sentry (suivi des erreurs techniques, si activé).",
          "Certains de ces prestataires sont situés hors de l'Union européenne ; les transferts sont encadrés par les clauses contractuelles types de la Commission européenne ou le Data Privacy Framework.",
        ],
      },
      {
        title: "Cookies et stockage local",
        paragraphs: [
          "Nous utilisons uniquement des cookies strictement nécessaires : maintien de votre connexion (subly_at, subly_rt) et sécurité de la connexion avec Google (subly_oauth). Ils ne nécessitent pas votre consentement.",
          "Votre langue et l'état de l'introduction sont gardés dans le stockage local de votre navigateur. Aucun cookie publicitaire ni de mesure d'audience.",
        ],
      },
      {
        title: "Vos droits",
        paragraphs: [
          `Vous pouvez accéder à vos données, les rectifier, les exporter (export CSV avec Premium, ou sur demande), les effacer (Réglages → Supprimer mon compte), vous opposer à un traitement ou en demander la limitation, en écrivant à ${c.email}. Réponse sous un mois.`,
          "Vous pouvez aussi introduire une réclamation auprès de la CNIL (www.cnil.fr).",
          "Dernière mise à jour : " + c.lastUpdate + ".",
        ],
      },
    ],
  },
};
