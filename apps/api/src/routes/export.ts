import { Router } from "express";
import { asyncHandler } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { toIsoDate } from "../lib/serialize.js";

export const exportRouter = Router();

/** RFC 4180 field: quoted when needed; formula-looking values are neutralised for spreadsheet apps. */
function csvField(value: string | number | null): string {
  if (value === null) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s) && typeof value === "string") s = `'${s}`;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

exportRouter.get(
  "/subscriptions.csv",
  asyncHandler(async (req, res) => {
    const subs = await prisma.subscription.findMany({ where: { userId: req.userId }, orderBy: { name: "asc" } });
    const header = [
      "name",
      "amount",
      "currency",
      "billing_cycle",
      "next_billing_date",
      "trial_ends_on",
      "category",
      "status",
      "payment_method",
      "remind_days_before",
      "notes",
      "created_at",
    ];
    const rows = subs.map((s) =>
      [
        s.name,
        (s.amountCents / 100).toFixed(2),
        s.currency,
        s.billingCycle,
        toIsoDate(s.nextBillingDate),
        s.trialEndsOn ? toIsoDate(s.trialEndsOn) : null,
        s.category,
        s.status,
        s.paymentMethod,
        s.remindDaysBefore,
        s.notes,
        s.createdAt.toISOString(),
      ]
        .map(csvField)
        .join(","),
    );
    // BOM so Excel opens UTF-8 accents correctly.
    const csv = "﻿" + [header.join(","), ...rows].join("\r\n") + "\r\n";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="subly-${toIsoDate(new Date())}.csv"`);
    res.send(csv);
  }),
);
