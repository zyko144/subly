import type { BankConnection } from "@prisma/client";
import type { BillingCycle, SyncSummary } from "@subly/shared";
import { listTransactions } from "../lib/enablebanking.js";
import { prisma } from "../lib/prisma.js";
import { toIsoDate } from "../lib/serialize.js";
import { applyDetections } from "./apply.js";
import { detectSubscriptions, type CatalogInfo, type Debit } from "./detect.js";

const HISTORY_DAYS = 400; // enough to see yearly subscriptions twice
const FALLBACK_HISTORY_DAYS = 89; // some banks only allow 90 days after the first hours of consent

const daysAgo = (n: number) => toIsoDate(new Date(Date.now() - n * 86_400_000));

/** Fetches debits of every account of a connection, then updates the user's subscriptions. */
export async function syncBankConnection(conn: BankConnection): Promise<SyncSummary> {
  if (conn.validUntil && conn.validUntil < new Date()) {
    await prisma.bankConnection.update({ where: { id: conn.id }, data: { status: "expired" } });
    throw new Error("Bank consent expired: reconnect the bank");
  }
  const accounts = await prisma.bankAccount.findMany({ where: { connectionId: conn.id } });
  const debits: Debit[] = [];
  try {
    for (const acc of accounts) {
      let txs;
      try {
        txs = await listTransactions(acc.providerAccountId, daysAgo(HISTORY_DAYS));
      } catch {
        txs = await listTransactions(acc.providerAccountId, daysAgo(FALLBACK_HISTORY_DAYS));
      }
      for (const t of txs) {
        if (t.credit_debit_indicator !== "DBIT") continue;
        const date = t.booking_date ?? t.value_date ?? t.transaction_date;
        if (!date) continue;
        debits.push({
          id: t.transaction_id ?? t.entry_reference ?? `${acc.id}:${date}:${t.transaction_amount.amount}`,
          date: date.slice(0, 10),
          amountCents: Math.round(Math.abs(Number(t.transaction_amount.amount)) * 100),
          currency: t.transaction_amount.currency,
          label: [t.creditor?.name, ...(t.remittance_information ?? [])].filter(Boolean).join(" "),
        });
      }
    }
  } catch (err) {
    await prisma.bankConnection.update({
      where: { id: conn.id },
      data: { status: "error", lastError: err instanceof Error ? err.message.slice(0, 300) : "sync failed" },
    });
    throw err;
  }

  const catalogRows = await prisma.catalogService.findMany();
  const catalog = new Map<string, CatalogInfo>(
    catalogRows.map((c) => [c.slug, { slug: c.slug, name: c.name, category: c.category as CatalogInfo["category"] }]),
  );
  const defaultCycles = new Map(catalogRows.filter((c) => c.defaultCycle).map((c) => [c.slug, c.defaultCycle as BillingCycle]));

  const today = toIsoDate(new Date());
  const detected = detectSubscriptions({ debits, today, catalog, defaultCycles });
  const summary = await applyDetections(conn.userId, detected, today);
  await prisma.bankConnection.update({
    where: { id: conn.id },
    data: { status: "active", lastSyncAt: new Date(), lastError: null },
  });
  return summary;
}

/** Daily job: sync every active connection, one at a time. */
export async function syncAllBanks(): Promise<{ synced: number; failed: number }> {
  const conns = await prisma.bankConnection.findMany({ where: { status: { in: ["active", "error"] } } });
  let synced = 0;
  let failed = 0;
  for (const c of conns) {
    try {
      await syncBankConnection(c);
      synced++;
    } catch (err) {
      failed++;
      console.warn(`[bank] sync failed for connection ${c.id}`, err instanceof Error ? err.message : err);
    }
  }
  return { synced, failed };
}
