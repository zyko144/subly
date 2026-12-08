import { Router } from "express";
import { z } from "zod";
import {
  bulkSubscriptionSchema,
  CATEGORIES,
  FREE_PLAN_LIMIT,
  STATUSES,
  subscriptionInputSchema,
  subscriptionUpdateSchema,
  type PricePoint,
  type SubscriptionInput,
} from "@subly/shared";
import { requirePremium } from "../middleware/premium.js";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { fromIsoDate, serializeSubscription } from "../lib/serialize.js";

export const subscriptionsRouter = Router();

const listQuery = z.object({
  status: z.enum(STATUSES).optional(),
  category: z.enum(CATEGORIES).optional(),
});

const dayOf = (iso: string) => Number(iso.slice(8, 10));

async function findOwned(userId: string, id: string) {
  const sub = await prisma.subscription.findFirst({ where: { id, userId } });
  if (!sub) throw new HttpError(404, "NOT_FOUND", "Subscription not found");
  return sub;
}

subscriptionsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const { status, category } = listQuery.parse(req.query);
    const rows = await prisma.subscription.findMany({
      where: { userId: req.userId, ...(status ? { status } : {}), ...(category ? { category } : {}) },
      orderBy: { nextBillingDate: "asc" },
    });
    res.json({ subscriptions: rows.map(serializeSubscription) });
  }),
);

subscriptionsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const sub = await findOwned(req.userId!, req.params.id);
    res.json({ subscription: serializeSubscription(sub) });
  }),
);

function createData(userId: string, defaultRemindDays: number, input: SubscriptionInput) {
  return {
    userId,
    catalogId: input.catalogId ?? null,
    name: input.name,
    amountCents: input.amountCents,
    currency: input.currency,
    billingCycle: input.billingCycle,
    billingDay: dayOf(input.nextBillingDate),
    nextBillingDate: fromIsoDate(input.nextBillingDate),
    trialEndsOn: input.trialEndsOn ? fromIsoDate(input.trialEndsOn) : null,
    category: input.category,
    paymentMethod: input.paymentMethod ?? null,
    remindDaysBefore: input.remindDaysBefore ?? defaultRemindDays,
    status: input.status ?? "active",
    notes: input.notes ?? null,
    priceHistory: { create: { amountCents: input.amountCents } },
  };
}

/** Throws PLAN_LIMIT if adding `adding` subscriptions would exceed the free plan. */
async function assertWithinPlan(user: { id: string; plan: string }, adding: number) {
  if (user.plan !== "free") return;
  const count = await prisma.subscription.count({ where: { userId: user.id, status: { not: "cancelled" } } });
  if (count + adding > FREE_PLAN_LIMIT) {
    throw new HttpError(403, "PLAN_LIMIT", `Free plan is limited to ${FREE_PLAN_LIMIT} subscriptions`);
  }
}

subscriptionsRouter.get(
  "/:id/price-history",
  requirePremium,
  asyncHandler(async (req, res) => {
    const sub = await findOwned(req.userId!, req.params.id);
    const points = await prisma.priceHistory.findMany({ where: { subscriptionId: sub.id }, orderBy: { changedAt: "asc" } });
    const history: PricePoint[] = points.map((p) => ({ amountCents: p.amountCents, changedAt: p.changedAt.toISOString() }));
    res.json({ currency: sub.currency, history });
  }),
);

subscriptionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = subscriptionInputSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    await assertWithinPlan(user, 1);
    const sub = await prisma.subscription.create({ data: createData(user.id, user.defaultRemindDays, input) });
    res.status(201).json({ subscription: serializeSubscription(sub) });
  }),
);

// Onboarding: add several subscriptions at once, all or nothing.
subscriptionsRouter.post(
  "/bulk",
  asyncHandler(async (req, res) => {
    const { subscriptions } = bulkSubscriptionSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    await assertWithinPlan(user, subscriptions.length);
    const created = await prisma.$transaction(
      subscriptions.map((input) => prisma.subscription.create({ data: createData(user.id, user.defaultRemindDays, input) })),
    );
    res.status(201).json({ subscriptions: created.map(serializeSubscription) });
  }),
);

subscriptionsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const input = subscriptionUpdateSchema.parse(req.body);
    const current = await findOwned(req.userId!, req.params.id);
    const priceChanged = input.amountCents !== undefined && input.amountCents !== current.amountCents;

    const { nextBillingDate, trialEndsOn, ...rest } = input;
    const sub = await prisma.subscription.update({
      where: { id: current.id },
      data: {
        ...rest,
        ...(nextBillingDate
          ? { nextBillingDate: fromIsoDate(nextBillingDate), billingDay: dayOf(nextBillingDate) }
          : {}),
        ...(trialEndsOn !== undefined ? { trialEndsOn: trialEndsOn ? fromIsoDate(trialEndsOn) : null } : {}),
        ...(priceChanged ? { priceHistory: { create: { amountCents: input.amountCents! } } } : {}),
        ...(input.status && input.status !== current.status ? { statusChangedAt: new Date() } : {}),
      },
    });
    res.json({ subscription: serializeSubscription(sub) });
  }),
);

subscriptionsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const sub = await findOwned(req.userId!, req.params.id);
    await prisma.subscription.delete({ where: { id: sub.id } });
    res.status(204).end();
  }),
);
