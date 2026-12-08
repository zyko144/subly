import { advanceBillingDate, type BillingCycle } from "@subly/shared";
import i18n from "../i18n";

const localeTag = () => (i18n.language === "en" ? "en-GB" : "fr-FR");

export const formatMoney = (cents: number, currency: string) =>
  new Intl.NumberFormat(localeTag(), { style: "currency", currency }).format(cents / 100);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(localeTag(), { day: "numeric", month: "short" }).format(new Date(`${iso}T00:00:00`));

/** Whole days from today (local) to an ISO date. */
export const daysUntil = (iso: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${iso}T00:00:00`).getTime() - today.getTime()) / 86_400_000);
};

/** "12,99" or "12.99" → 1299 cents; returns null if not a valid amount. */
export const parseAmount = (value: string): number | null => {
  const n = Number(value.replace(",", ".").trim());
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};

/** Short month label from "YYYY-MM" (e.g. "Sept", "Oct"). */
export const formatMonth = (ym: string) => {
  const label = new Intl.DateTimeFormat(localeTag(), { month: "short" }).format(new Date(`${ym}-01T00:00:00`));
  return label.charAt(0).toUpperCase() + label.slice(1).replace(".", "");
};

export const formatLongDate = (iso: string) =>
  new Intl.DateTimeFormat(localeTag(), { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}T00:00:00`));

/** A subscription counts as "on trial" while its trial end date is today or later. */
export const isOnTrial = (trialEndsOn: string | null) => !!trialEndsOn && daysUntil(trialEndsOn) >= 0;

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Default next charge for a new subscription: one billing cycle from today. */
export const defaultNextDate = (cycle: BillingCycle) => {
  const today = todayIso();
  return advanceBillingDate(today, cycle, Number(today.slice(8, 10)));
};
