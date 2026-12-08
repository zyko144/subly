import { z } from "zod";

export const BILLING_CYCLES = ["weekly", "monthly", "quarterly", "yearly"] as const;
export const STATUSES = ["active", "paused", "cancelled"] as const;
export const CATEGORIES = [
  "streaming",
  "music",
  "telecom",
  "sport",
  "cloud",
  "gaming",
  "software",
  "press",
  "other",
] as const;
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "CAD", "MAD"] as const;
export const LOCALES = ["fr", "en"] as const;
export const FREE_PLAN_LIMIT = 8;

export type BillingCycle = (typeof BILLING_CYCLES)[number];
export type SubscriptionStatus = (typeof STATUSES)[number];
export type Category = (typeof CATEGORIES)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format AAAA-MM-JJ attendu");

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  locale: z.enum(LOCALES).optional(),
  timezone: z.string().min(1).max(64).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: z.string().min(8).max(128) });
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string().min(8).max(128),
});
export const changeEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().max(128).optional(),
});

export const updateMeSchema = z
  .object({
    locale: z.enum(LOCALES),
    baseCurrency: z.enum(CURRENCIES),
    timezone: z.string().min(1).max(64),
    defaultRemindDays: z.number().int().min(0).max(30),
    notifyPush: z.boolean(),
    notifyEmail: z.boolean(),
  })
  .partial();

export const subscriptionInputSchema = z.object({
  catalogId: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(1).max(80),
  amountCents: z.number().int().min(0).max(10_000_000),
  currency: z.enum(CURRENCIES),
  billingCycle: z.enum(BILLING_CYCLES),
  nextBillingDate: isoDate,
  trialEndsOn: isoDate.nullable().optional(),
  category: z.enum(CATEGORIES),
  paymentMethod: z.string().trim().max(60).nullable().optional(),
  remindDaysBefore: z.number().int().min(0).max(30).optional(),
  status: z.enum(STATUSES).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const subscriptionUpdateSchema = subscriptionInputSchema.partial();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type SubscriptionInput = z.infer<typeof subscriptionInputSchema>;
export type SubscriptionUpdate = z.infer<typeof subscriptionUpdateSchema>;

export interface User {
  id: string;
  email: string;
  locale: (typeof LOCALES)[number];
  baseCurrency: string;
  timezone: string;
  defaultRemindDays: number;
  notifyPush: boolean;
  notifyEmail: boolean;
  plan: "free" | "premium";
  premiumUntil: string | null;
  cancelAtPeriodEnd: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
}

export interface PricePoint {
  amountCents: number;
  changedAt: string;
}

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export interface CatalogService {
  id: number;
  name: string;
  slug: string;
  category: Category;
  logoUrl: string | null;
  cancelUrl: string | null;
  defaultAmountCents: number | null;
  defaultCycle: BillingCycle | null;
  popularRank: number | null;
}

export interface StatsHistory {
  currency: string;
  months: { month: string; monthlyCents: number }[]; // month = "YYYY-MM", oldest first
}

export const bulkSubscriptionSchema = z.object({
  subscriptions: z.array(subscriptionInputSchema).min(1).max(50),
});

export interface Subscription {
  id: string;
  catalogId: number | null;
  name: string;
  amountCents: number;
  currency: string;
  billingCycle: BillingCycle;
  billingDay: number;
  nextBillingDate: string;
  trialEndsOn: string | null;
  category: Category;
  paymentMethod: string | null;
  remindDaysBefore: number;
  status: SubscriptionStatus;
  notes: string | null;
  createdAt: string;
  source: SubscriptionSource;
  verifiedAt: string | null;
  lastChargeDate: string | null;
  cancelDetectedAt: string | null;
}

export type SubscriptionSource = "manual" | "bank" | "spotify";

export interface BankInfo {
  name: string;
  country: string;
  logo: string | null;
}

export interface BankConnectionInfo {
  id: string;
  bankName: string;
  status: "pending" | "active" | "expired" | "error" | "revoked";
  validUntil: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  accounts: { label: string | null; ibanMasked: string | null }[];
}

export interface SyncSummary {
  created: number;
  updated: number;
  cancelled: number;
  skippedForPlan: number;
}

export interface ConnectionsState {
  bank: { enabled: boolean; connections: BankConnectionInfo[] };
  spotify: { enabled: boolean; link: { plan: string | null; lastCheckedAt: string | null; lastError: string | null } | null };
}

export interface StatsSummary {
  currency: string;
  monthlyCents: number;
  yearlyCents: number;
  activeCount: number;
  byCategory: { category: Category; monthlyCents: number }[];
  upcoming: Pick<Subscription, "id" | "name" | "amountCents" | "currency" | "nextBillingDate" | "trialEndsOn">[];
}

export interface ApiError {
  error: { code: string; message: string; details?: unknown };
}

/** Converts an amount billed per cycle to its monthly equivalent (in cents, rounded). */
export function toMonthlyCents(amountCents: number, cycle: BillingCycle): number {
  switch (cycle) {
    case "weekly":
      return Math.round((amountCents * 52) / 12);
    case "monthly":
      return amountCents;
    case "quarterly":
      return Math.round(amountCents / 3);
    case "yearly":
      return Math.round(amountCents / 12);
  }
}

/**
 * Next billing date after `from` for a given cycle, keeping the original day of month
 * (a subscription on the 31st falls on the 30th/28th in short months, then returns to the 31st).
 * Dates are ISO strings (YYYY-MM-DD), computed in UTC to avoid timezone drift.
 */
export function advanceBillingDate(from: string, cycle: BillingCycle, billingDay: number): string {
  const [y, m, d] = from.split("-").map(Number);
  if (cycle === "weekly") {
    const dt = new Date(Date.UTC(y, m - 1, d + 7));
    return dt.toISOString().slice(0, 10);
  }
  const months = cycle === "monthly" ? 1 : cycle === "quarterly" ? 3 : 12;
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(billingDay, lastDay));
  return target.toISOString().slice(0, 10);
}
