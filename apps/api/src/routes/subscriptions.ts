import { Router } from "express";
import { z } from "zod";
import {
  CATEGORIES,
  FREE_PLAN_LIMIT,
  STATUSES,
  subscriptionInputSchema,
  subscriptionUpdateSchema,
} from "@subly/shared";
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

subscriptionsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = subscriptionInputSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });

    if (user.plan === "free") {
      const count = await prisma.subscription.count({ where: { userId: user.id, status: { not: "cancelled" } } });
      if (count >= FREE_PLAN_LIMIT) {
        throw new HttpError(403, "PLAN_LIMIT", `Free plan is limited to ${FREE_PLAN_LIMIT} subscriptions`);
      }
    }

    const sub = await prisma.subscription.create({
      data: {
        userId: user.id,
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
        remindDaysBefore: input.remindDaysBefore ?? user.defaultRemindDays,
        status: input.status ?? "active",
        notes: input.notes ?? null,
        priceHistory: { create: { amountCents: input.amountCents } },
      },
    });
    res.status(201).json({ subscription: serializeSubscription(sub) });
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
