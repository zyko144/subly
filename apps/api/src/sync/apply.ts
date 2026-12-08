import type { Subscription as DbSubscription } from "@prisma/client";
import { FREE_PLAN_LIMIT, type BillingCycle, type SyncSummary } from "@subly/shared";
import { prisma } from "../lib/prisma.js";
import { fromIsoDate, toIsoDate } from "../lib/serialize.js";
import { sendPush } from "../reminders/senders.js";
import { isLapsed, normalizeLabel, type DetectedSubscription } from "./detect.js";

const sameName = (a: string, b: string) => normalizeLabel(a) === normalizeLabel(b);

async function notifyCancelled(userId: string, locale: string, sub: DbSubscription) {
  const fr = locale !== "en";
  await sendPush(userId, {
    title: fr ? `${sub.name} : résiliation détectée` : `${sub.name}: cancellation detected`,
    body: fr
      ? "Le prélèvement attendu n'est pas arrivé. L'abonnement est passé en « Résilié » dans Subly."
      : "The expected charge didn't arrive. The subscription is now marked as cancelled in Subly.",
    url: `/subscriptions/${sub.id}`,
    tag: `cancel-${sub.id}`,
  }).catch(() => 0);
}

/**
 * Merges subscriptions detected from bank debits into the user's list:
 *  - known ones get the real amount, cycle, next date and a "verified" stamp;
 *  - new ones are added (within the free plan limit);
 *  - those whose charge stopped are marked cancelled, and the user is notified.
 */
export async function applyDetections(userId: string, detected: DetectedSubscription[], today: string): Promise<SyncSummary> {
  const summary: SyncSummary = { created: 0, updated: 0, cancelled: 0, skippedForPlan: 0 };
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const subs = await prisma.subscription.findMany({ where: { userId } });
  const catalog = await prisma.catalogService.findMany({ select: { id: true, slug: true } });
  const idBySlug = new Map(catalog.map((c) => [c.slug, c.id]));
  const now = new Date();
  const matched = new Set<string>();

  let activeCount = subs.filter((s) => s.status !== "cancelled").length;

  for (const d of detected) {
    const catalogId = d.catalogSlug ? idBySlug.get(d.catalogSlug) ?? null : null;
    const existing =
      subs.find((s) => s.merchantKey === d.key) ??
      (catalogId ? subs.find((s) => s.catalogId === catalogId) : undefined) ??
      subs.find((s) => sameName(s.name, d.name));
    if (existing) matched.add(existing.id);
    const lastCharge = fromIsoDate(d.lastChargeDate);

    if (d.lapsed) {
      // Charge stopped: cancel it in Subly (only if it was still active here).
      if (existing && existing.status === "active") {
        const updated = await prisma.subscription.update({
          where: { id: existing.id },
          data: {
            status: "cancelled",
            statusChangedAt: now,
            cancelDetectedAt: now,
            lastChargeDate: lastCharge,
            merchantKey: d.key,
            verifiedAt: now,
          },
        });
        summary.cancelled++;
        await notifyCancelled(userId, user.locale, updated);
      }
      continue;
    }

    if (existing) {
      // A new charge after a cancellation means it is still running.
      const charged_after_cancel =
        existing.status !== "active" && (!existing.statusChangedAt || lastCharge > existing.statusChangedAt);
      const priceChanged = existing.amountCents !== d.amountCents || existing.currency !== d.currency;
      await prisma.subscription.update({
        where: { id: existing.id },
        data: {
          amountCents: d.amountCents,
          currency: d.currency,
          billingCycle: d.billingCycle,
          billingDay: d.billingDay,
          nextBillingDate: fromIsoDate(d.nextBillingDate),
          lastChargeDate: lastCharge,
          verifiedAt: now,
          merchantKey: d.key,
          source: existing.source === "spotify" ? "spotify" : "bank",
          catalogId: existing.catalogId ?? catalogId,
          ...(charged_after_cancel ? { status: "active", statusChangedAt: now, cancelDetectedAt: null } : {}),
          ...(priceChanged ? { priceHistory: { create: { amountCents: d.amountCents } } } : {}),
        },
      });
      summary.updated++;
      continue;
    }

    if (user.plan === "free" && activeCount >= FREE_PLAN_LIMIT) {
      summary.skippedForPlan++;
      continue;
    }
    await prisma.subscription.create({
      data: {
        userId,
        catalogId,
        name: d.name,
        amountCents: d.amountCents,
        currency: d.currency,
        billingCycle: d.billingCycle,
        billingDay: d.billingDay,
        nextBillingDate: fromIsoDate(d.nextBillingDate),
        category: d.category,
        remindDaysBefore: user.defaultRemindDays,
        source: "bank",
        merchantKey: d.key,
        verifiedAt: now,
        lastChargeDate: lastCharge,
        priceHistory: { create: { amountCents: d.amountCents } },
      },
    });
    activeCount++;
    summary.created++;
  }

  // Bank-tracked subscriptions that no longer appear at all: cancelled once their charge is overdue.
  for (const s of subs) {
    if (matched.has(s.id) || s.source !== "bank" || s.status !== "active" || !s.lastChargeDate) continue;
    if (isLapsed(toIsoDate(s.lastChargeDate), s.billingCycle as BillingCycle, s.billingDay, today)) {
      const updated = await prisma.subscription.update({
        where: { id: s.id },
        data: { status: "cancelled", statusChangedAt: now, cancelDetectedAt: now },
      });
      summary.cancelled++;
      await notifyCancelled(userId, user.locale, updated);
    }
  }
  return summary;
}
