import Stripe from "stripe";
import { env } from "./env.js";
import { HttpError } from "./errors.js";
import { prisma } from "./prisma.js";

let client: Stripe | null = null;

export const billingEnabled = () => !!(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_MONTHLY && env.STRIPE_PRICE_YEARLY);

/** Lazily created client (so the API boots without Stripe keys in dev). */
export function stripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) throw new HttpError(503, "BILLING_DISABLED", "Billing is not configured");
  client ??= new Stripe(env.STRIPE_SECRET_KEY);
  return client;
}

/** Statuses that grant Premium. `past_due` keeps access while Stripe retries the payment. */
const PREMIUM_STATUSES = new Set(["active", "trialing", "past_due"]);

/**
 * Mirrors a Stripe subscription onto the user (plan, period end, cancellation flag).
 * Called from the webhook for every subscription event; the latest state always wins.
 */
export async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const user =
    (await prisma.user.findUnique({ where: { stripeCustomerId: customerId } })) ??
    (sub.metadata?.userId ? await prisma.user.findUnique({ where: { id: sub.metadata.userId } }) : null);
  if (!user) {
    console.warn(`[stripe] no user for customer ${customerId}`);
    return;
  }
  // A user has one Subly subscription; ignore events about an older one once a newer one is linked.
  if (user.stripeSubscriptionId && user.stripeSubscriptionId !== sub.id && sub.status !== "active" && sub.status !== "trialing") return;

  const premium = PREMIUM_STATUSES.has(sub.status);
  // Since API version 2025-03, the billing period lives on each subscription item.
  const periodEnd = Math.max(0, ...sub.items.data.map((i) => i.current_period_end ?? 0));

  await prisma.user.update({
    where: { id: user.id },
    data: {
      plan: premium ? "premium" : "free",
      stripeCustomerId: customerId,
      stripeSubscriptionId: sub.id,
      premiumUntil: periodEnd ? new Date(periodEnd * 1000) : null,
      cancelAtPeriodEnd: sub.cancel_at_period_end,
    },
  });
}
