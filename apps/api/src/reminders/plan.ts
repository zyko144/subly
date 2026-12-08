import { advanceBillingDate, type BillingCycle } from "@subly/shared";

/** Reminders go out from this local hour (users' own timezone), never at night. */
export const SEND_FROM_HOUR = 9;
export const SEND_UNTIL_HOUR = 21;
/** A trial-end alert is sent at least this many days before the trial ends. */
export const MIN_TRIAL_NOTICE_DAYS = 2;

export type ReminderKind = "billing" | "trial_end";

export interface PlanSubscription {
  id: string;
  name: string;
  amountCents: number;
  currency: string;
  billingCycle: BillingCycle;
  billingDay: number;
  nextBillingDate: string; // YYYY-MM-DD
  trialEndsOn: string | null;
  remindDaysBefore: number;
}

export interface PlannedReminder {
  subscriptionId: string;
  kind: ReminderKind;
  date: string; // the billing date or the trial end date
  daysLeft: number;
}

export interface Plan {
  advances: { id: string; nextBillingDate: string }[];
  reminders: PlannedReminder[];
}

/** Local calendar date (YYYY-MM-DD) and hour for an instant in a timezone. */
export function localNow(now: Date, timeZone: string): { date: string; hour: number } {
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  } catch {
    tz = "UTC"; // invalid timezone stored: fall back rather than crash the worker
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const reminderKey = (r: { subscriptionId: string; kind: string; date: string }) => `${r.subscriptionId}|${r.kind}|${r.date}`;

/**
 * Decides, for one user's active subscriptions, which billing dates have passed (and must move to the next cycle)
 * and which reminders are due now. Pure: no I/O, so it is unit-tested directly.
 */
export function planReminders(params: {
  now: Date;
  timeZone: string;
  subscriptions: PlanSubscription[];
  alreadySent: Set<string>;
}): Plan {
  const { date: today, hour } = localNow(params.now, params.timeZone);
  const inSendWindow = hour >= SEND_FROM_HOUR && hour <= SEND_UNTIL_HOUR;
  const plan: Plan = { advances: [], reminders: [] };

  for (const s of params.subscriptions) {
    // 1. A billing date in the past has been charged: roll it forward to the next one still to come.
    let next = s.nextBillingDate;
    let guard = 0;
    while (next < today && guard++ < 1000) next = advanceBillingDate(next, s.billingCycle, s.billingDay);
    if (next !== s.nextBillingDate) plan.advances.push({ id: s.id, nextBillingDate: next });

    if (!inSendWindow) continue;

    // 2. Upcoming charge within the user's reminder window.
    const billingDays = daysBetween(today, next);
    if (billingDays >= 0 && billingDays <= s.remindDaysBefore) {
      const r: PlannedReminder = { subscriptionId: s.id, kind: "billing", date: next, daysLeft: billingDays };
      if (!params.alreadySent.has(reminderKey(r))) plan.reminders.push(r);
    }

    // 3. Free trial ending soon (the first real charge follows).
    if (s.trialEndsOn) {
      const trialDays = daysBetween(today, s.trialEndsOn);
      if (trialDays >= 0 && trialDays <= Math.max(s.remindDaysBefore, MIN_TRIAL_NOTICE_DAYS)) {
        const r: PlannedReminder = { subscriptionId: s.id, kind: "trial_end", date: s.trialEndsOn, daysLeft: trialDays };
        if (!params.alreadySent.has(reminderKey(r))) plan.reminders.push(r);
      }
    }
  }
  return plan;
}
