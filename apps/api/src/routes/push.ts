import { Router } from "express";
import { z } from "zod";
import { pushSubscriptionSchema } from "@subly/shared";
import { env } from "../lib/env.js";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { pushEnabled, sendPush } from "../reminders/senders.js";

export const pushRouter = Router();

pushRouter.get("/public-key", (_req, res) => {
  res.json({ enabled: pushEnabled, publicKey: pushEnabled ? env.VAPID_PUBLIC_KEY : null });
});

// Registers (or re-assigns) this browser/device for the current user.
pushRouter.post(
  "/subscribe",
  asyncHandler(async (req, res) => {
    if (!pushEnabled) throw new HttpError(503, "PUSH_DISABLED", "Push notifications are not configured");
    const { endpoint, keys } = pushSubscriptionSchema.parse(req.body);
    await prisma.pushSubscription.upsert({
      where: { endpoint },
      update: { userId: req.userId!, p256dh: keys.p256dh, auth: keys.auth },
      create: { userId: req.userId!, endpoint, p256dh: keys.p256dh, auth: keys.auth },
    });
    res.status(204).end();
  }),
);

pushRouter.delete(
  "/subscribe",
  asyncHandler(async (req, res) => {
    const { endpoint } = z.object({ endpoint: z.string().url() }).parse(req.body);
    await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: req.userId } });
    res.status(204).end();
  }),
);

pushRouter.post(
  "/test",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    const fr = user.locale !== "en";
    const delivered = await sendPush(user.id, {
      title: fr ? "Les rappels sont activés 🎉" : "Reminders are on 🎉",
      body: fr ? "Vous serez prévenu avant chaque prélèvement." : "You'll be notified before every charge.",
      url: "/",
      tag: "test",
    });
    if (delivered === 0) throw new HttpError(409, "NO_DEVICE", "No device could be reached");
    res.json({ delivered });
  }),
);
