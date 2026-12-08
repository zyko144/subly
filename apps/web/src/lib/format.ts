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

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
