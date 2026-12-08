import type { Subscription as DbSubscription, User as DbUser } from "@prisma/client";
import type { BillingCycle, Category, Subscription, SubscriptionStatus, User } from "@subly/shared";

export const toIsoDate = (d: Date) => d.toISOString().slice(0, 10);
export const fromIsoDate = (s: string) => new Date(`${s}T00:00:00.000Z`);

export function serializeUser(u: DbUser): User {
  return {
    id: u.id,
    email: u.email,
    locale: u.locale as User["locale"],
    baseCurrency: u.baseCurrency,
    timezone: u.timezone,
    defaultRemindDays: u.defaultRemindDays,
    notifyPush: u.notifyPush,
    notifyEmail: u.notifyEmail,
    plan: u.plan as User["plan"],
    premiumUntil: u.premiumUntil ? u.premiumUntil.toISOString() : null,
    cancelAtPeriodEnd: u.cancelAtPeriodEnd,
    hasPassword: !!u.passwordHash,
    googleLinked: !!u.googleId,
  };
}

export function serializeSubscription(s: DbSubscription): Subscription {
  return {
    id: s.id,
    catalogId: s.catalogId,
    name: s.name,
    amountCents: s.amountCents,
    currency: s.currency,
    billingCycle: s.billingCycle as BillingCycle,
    billingDay: s.billingDay,
    nextBillingDate: toIsoDate(s.nextBillingDate),
    trialEndsOn: s.trialEndsOn ? toIsoDate(s.trialEndsOn) : null,
    category: s.category as Category,
    paymentMethod: s.paymentMethod,
    remindDaysBefore: s.remindDaysBefore,
    status: s.status as SubscriptionStatus,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
    source: s.source as Subscription["source"],
    verifiedAt: s.verifiedAt ? s.verifiedAt.toISOString() : null,
    lastChargeDate: s.lastChargeDate ? toIsoDate(s.lastChargeDate) : null,
    cancelDetectedAt: s.cancelDetectedAt ? s.cancelDetectedAt.toISOString() : null,
  };
}
