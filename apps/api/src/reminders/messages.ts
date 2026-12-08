import { emailLayout } from "../lib/emailLayout.js";
import type { ReminderKind } from "./plan.js";

export interface ReminderMessage {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const money = (cents: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-FR", { style: "currency", currency }).format(cents / 100);

function when(daysLeft: number, locale: string) {
  if (locale === "en") return daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`;
  return daysLeft === 0 ? "aujourd'hui" : daysLeft === 1 ? "demain" : `dans ${daysLeft} jours`;
}

export function buildMessage(input: {
  locale: string;
  kind: ReminderKind;
  subscriptionId: string;
  name: string;
  amountCents: number;
  currency: string;
  daysLeft: number;
}): ReminderMessage {
  const { locale, kind, name, daysLeft } = input;
  const amount = money(input.amountCents, input.currency, locale);
  const w = when(daysLeft, locale);
  const url = `/subscriptions/${input.subscriptionId}`;
  const tag = `${kind}-${input.subscriptionId}`;

  if (kind === "trial_end") {
    return locale === "en"
      ? { title: `${name}: free trial ends ${w}`, body: `Cancel before then if you don't want to pay ${amount}.`, url, tag }
      : { title: `${name} : fin de l'essai ${w}`, body: `Résiliez avant si vous ne voulez pas payer ${amount}.`, url, tag };
  }
  return locale === "en"
    ? { title: `${name} is coming up!`, body: `Your ${amount} charge will happen ${w}.`, url, tag }
    : { title: `${name} arrive bientôt !`, body: `Votre prélèvement de ${amount} aura lieu ${w}.`, url, tag };
}

/** Reminder email, in the shared Subly layout. */
export function renderEmail(msg: ReminderMessage, appUrl: string, locale: string) {
  return emailLayout({
    title: msg.title,
    body: msg.body,
    ctaLabel: locale === "en" ? "Open Subly" : "Ouvrir Subly",
    ctaUrl: `${appUrl}${msg.url}`,
    footer:
      locale === "en"
        ? "You receive this email because reminders are on in your Subly settings."
        : "Vous recevez cet email car les rappels sont activés dans vos réglages Subly.",
  });
}
