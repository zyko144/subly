import express, { Router } from "express";
import type Stripe from "stripe";
import { z } from "zod";
import { env } from "../lib/env.js";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { billingEnabled, stripe, syncSubscription } from "../lib/stripe.js";

export const billingRouter = Router();

billingRouter.get("/config", (_req, res) => {
  res.json({ enabled: billingEnabled() });
});

const checkoutSchema = z.object({ interval: z.enum(["monthly", "yearly"]) });

billingRouter.post(
  "/checkout",
  asyncHandler(async (req, res) => {
    if (!billingEnabled()) throw new HttpError(503, "BILLING_DISABLED", "Billing is not configured");
    const { interval } = checkoutSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    if (user.plan === "premium") throw new HttpError(409, "ALREADY_PREMIUM", "Already Premium");

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe().customers.create({ email: user.email, metadata: { userId: user.id } });
      customerId = customer.id;
      await prisma.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
    }

    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: interval === "monthly" ? env.STRIPE_PRICE_MONTHLY! : env.STRIPE_PRICE_YEARLY!, quantity: 1 }],
      subscription_data: { metadata: { userId: user.id } },
      allow_promotion_codes: true,
      locale: user.locale === "en" ? "en" : "fr",
      success_url: `${env.APP_URL}/premium?success=1`,
      cancel_url: `${env.APP_URL}/premium`,
    });
    res.json({ url: session.url });
  }),
);

// Stripe-hosted page to change plan, update the card, see invoices or cancel.
billingRouter.post(
  "/portal",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    if (!user.stripeCustomerId) throw new HttpError(404, "NO_CUSTOMER", "No billing account yet");
    const session = await stripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${env.APP_URL}/settings`,
    });
    res.json({ url: session.url });
  }),
);

/**
 * Stripe webhook. Mounted BEFORE express.json(): the signature is checked against the raw body.
 * Configure in Stripe: checkout.session.completed, customer.subscription.created/updated/deleted.
 */
export const stripeWebhook = Router();

stripeWebhook.post(
  "/",
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncHandler(async (req, res) => {
    if (!env.STRIPE_WEBHOOK_SECRET) throw new HttpError(503, "BILLING_DISABLED", "Webhook secret missing");
    let event: Stripe.Event;
    try {
      event = stripe().webhooks.constructEvent(req.body as Buffer, req.header("stripe-signature") ?? "", env.STRIPE_WEBHOOK_SECRET);
    } catch {
      throw new HttpError(400, "BAD_SIGNATURE", "Invalid Stripe signature");
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.subscription) {
          const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
          // Link the customer first, then mirror the subscription's real state.
          if (session.client_reference_id && session.customer) {
            const customerId = typeof session.customer === "string" ? session.customer : session.customer.id;
            await prisma.user.updateMany({ where: { id: session.client_reference_id }, data: { stripeCustomerId: customerId } });
          }
          await syncSubscription(await stripe().subscriptions.retrieve(subId));
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object);
        break;
      default:
        break; // other events are acknowledged and ignored
    }
    res.json({ received: true });
  }),
);
