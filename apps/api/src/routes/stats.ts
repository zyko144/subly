import { Router } from "express";
import { z } from "zod";
import { toMonthlyCents, type BillingCycle, type Category, type StatsHistory, type StatsSummary } from "@subly/shared";
import { asyncHandler } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { getConverter } from "../lib/rates.js";
import { fromIsoDate, toIsoDate } from "../lib/serialize.js";

export const statsRouter = Router();

const summaryQuery = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });

statsRouter.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const { days } = summaryQuery.parse(req.query);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    const active = await prisma.subscription.findMany({
      where: { userId: user.id, status: "active" },
      orderBy: { nextBillingDate: "asc" },
    });
    const convert = await getConverter(user.baseCurrency);

    const byCategory = new Map<Category, number>();
    let monthlyCents = 0;
    for (const s of active) {
      const monthly = convert(toMonthlyCents(s.amountCents, s.billingCycle as BillingCycle), s.currency);
      monthlyCents += monthly;
      const cat = s.category as Category;
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + monthly);
    }

    const today = toIsoDate(new Date());
    const horizon = new Date(fromIsoDate(today).getTime() + days * 86_400_000);
    const upcoming = active
      .filter((s) => s.nextBillingDate <= horizon)
      .slice(0, 10)
      .map((s) => ({
        id: s.id,
        name: s.name,
        amountCents: s.amountCents,
        currency: s.currency,
        nextBillingDate: toIsoDate(s.nextBillingDate),
        trialEndsOn: s.trialEndsOn ? toIsoDate(s.trialEndsOn) : null,
      }));

    const summary: StatsSummary = {
      currency: user.baseCurrency,
      monthlyCents,
      yearlyCents: monthlyCents * 12,
      activeCount: active.length,
      byCategory: [...byCategory.entries()]
        .map(([category, cents]) => ({ category, monthlyCents: cents }))
        .sort((a, b) => b.monthlyCents - a.monthlyCents),
      upcoming,
    };
    res.json(summary);
  }),
);

const historyQuery = z.object({ months: z.coerce.number().int().min(2).max(24).default(6) });

/**
 * Monthly cost at the end of each of the last N months (current month included), in the user's currency.
 * Uses each subscription's creation date and its price history at that time.
 * Paused/cancelled subscriptions count until the month of their status change.
 */
statsRouter.get(
  "/history",
  asyncHandler(async (req, res) => {
    const { months } = historyQuery.parse(req.query);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    const subs = await prisma.subscription.findMany({
      where: { userId: user.id },
      include: { priceHistory: { orderBy: { changedAt: "asc" } } },
    });
    const convert = await getConverter(user.baseCurrency);

    const now = new Date();
    const result: StatsHistory["months"] = [];
    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
      let total = 0;
      for (const s of subs) {
        if (s.createdAt >= end) continue;
        // Paused/cancelled: counted only for months that ended before the change.
        if (s.status !== "active" && (!s.statusChangedAt || s.statusChangedAt < end)) continue;
        const price = s.priceHistory.filter((p) => p.changedAt < end).at(-1)?.amountCents ?? s.amountCents;
        total += convert(toMonthlyCents(price, s.billingCycle as BillingCycle), s.currency);
      }
      result.push({ month: start.toISOString().slice(0, 7), monthlyCents: total });
    }
    const history: StatsHistory = { currency: user.baseCurrency, months: result };
    res.json(history);
  }),
);
