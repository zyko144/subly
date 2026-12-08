import { Prisma } from "@prisma/client";
import type { BillingCycle } from "@subly/shared";
import { prisma } from "../lib/prisma.js";
import { fromIsoDate, toIsoDate } from "../lib/serialize.js";
import { buildMessage } from "./messages.js";
import { planReminders, reminderKey } from "./plan.js";
import { sendEmail, sendPush } from "./senders.js";

export interface RunStats {
  users: number;
  advanced: number;
  reminders: number;
  pushDelivered: number;
  emailsSent: number;
}

/**
 * One pass of the reminder job. Safe to run often and from several processes at once:
 * each reminder is claimed by inserting its row in reminders_sent before sending (primary key = no duplicates).
 */
export async function runReminders(now = new Date()): Promise<RunStats> {
  const stats: RunStats = { users: 0, advanced: 0, reminders: 0, pushDelivered: 0, emailsSent: 0 };
  const horizon = new Date(now.getTime() + 40 * 86_400_000); // reminder windows are at most 30 days

  const users = await prisma.user.findMany({
    where: { subscriptions: { some: { status: "active" } } },
    select: { id: true, email: true, locale: true, timezone: true, plan: true, notifyPush: true, notifyEmail: true },
  });

  for (const user of users) {
    stats.users++;
    const subs = await prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: "active",
        OR: [{ nextBillingDate: { lte: horizon } }, { trialEndsOn: { gte: fromIsoDate(toIsoDate(now)), lte: horizon } }],
      },
    });
    if (subs.length === 0) continue;

    const sent = await prisma.reminderSent.findMany({
      where: { subscriptionId: { in: subs.map((s) => s.id) }, billingDate: { gte: new Date(now.getTime() - 2 * 86_400_000) } },
    });
    const alreadySent = new Set(
      sent.map((r) => reminderKey({ subscriptionId: r.subscriptionId, kind: r.kind, date: toIsoDate(r.billingDate) })),
    );

    const plan = planReminders({
      now,
      timeZone: user.timezone,
      alreadySent,
      subscriptions: subs.map((s) => ({
        id: s.id,
        name: s.name,
        amountCents: s.amountCents,
        currency: s.currency,
        billingCycle: s.billingCycle as BillingCycle,
        billingDay: s.billingDay,
        nextBillingDate: toIsoDate(s.nextBillingDate),
        trialEndsOn: s.trialEndsOn ? toIsoDate(s.trialEndsOn) : null,
        remindDaysBefore: s.remindDaysBefore,
      })),
    });

    for (const a of plan.advances) {
      await prisma.subscription.update({ where: { id: a.id }, data: { nextBillingDate: fromIsoDate(a.nextBillingDate) } });
      stats.advanced++;
    }

    for (const r of plan.reminders) {
      try {
        await prisma.reminderSent.create({ data: { subscriptionId: r.subscriptionId, billingDate: fromIsoDate(r.date), kind: r.kind } });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue; // claimed by another run
        throw err;
      }
      const sub = subs.find((s) => s.id === r.subscriptionId)!;
      const msg = buildMessage({
        locale: user.locale,
        kind: r.kind,
        subscriptionId: sub.id,
        name: sub.name,
        amountCents: sub.amountCents,
        currency: sub.currency,
        daysLeft: r.daysLeft,
      });
      stats.reminders++;
      if (user.notifyPush) stats.pushDelivered += await sendPush(user.id, msg);
      if (user.plan === "premium" && user.notifyEmail && (await sendEmail(user.email, msg, user.locale))) stats.emailsSent++;
    }
  }
  return stats;
}
