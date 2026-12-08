import crypto from "node:crypto";
import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import type { BankInfo, ConnectionsState } from "@subly/shared";
import { encrypt } from "../lib/crypto.js";
import { bankEnabled, createSession, deleteSession, listBanks, startAuth } from "../lib/enablebanking.js";
import { env } from "../lib/env.js";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { syncBankConnection } from "../sync/bank.js";
import {
  applySpotifyPlan,
  checkSpotifyLink,
  exchangeSpotifyCode,
  fetchSpotifyProfile,
  spotifyCallbackUrl,
  spotifyEnabled,
} from "../sync/spotify.js";

/**
 * Linked accounts: the user's bank (to read real subscription charges) and Spotify (plan status).
 * The two OAuth-style callbacks are reached by a top-level redirect from the bank / Spotify, so they
 * identify the user by the `state` value, not by the session cookie (which may have expired meanwhile).
 */
export const connectionsRouter = Router();

const appRedirect = (path: string) => `${env.APP_URL}${path}`;
const CONSENT_DAYS = 180;

let banksCache: { country: string; at: number; banks: BankInfo[]; maxValidity: Map<string, number> } | null = null;

async function banksFor(country: string) {
  if (banksCache && banksCache.country === country && Date.now() - banksCache.at < 6 * 3600_000) return banksCache;
  const list = await listBanks(country);
  banksCache = {
    country,
    at: Date.now(),
    banks: list.map((b) => ({ name: b.name, country: b.country, logo: b.logo ?? null })).sort((a, b) => a.name.localeCompare(b.name)),
    maxValidity: new Map(list.map((b) => [b.name, b.maximum_consent_validity ?? CONSENT_DAYS * 86400])),
  };
  return banksCache;
}

connectionsRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const [conns, spotify] = await Promise.all([
      prisma.bankConnection.findMany({
        where: { userId: req.userId, status: { not: "revoked" } },
        include: { accounts: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.serviceLink.findUnique({ where: { userId_provider: { userId: req.userId!, provider: "spotify" } } }),
    ]);
    const state: ConnectionsState = {
      bank: {
        enabled: bankEnabled(),
        connections: conns
          .filter((c) => c.status !== "pending")
          .map((c) => ({
            id: c.id,
            bankName: c.bankName,
            status: c.status as ConnectionsState["bank"]["connections"][number]["status"],
            validUntil: c.validUntil?.toISOString() ?? null,
            lastSyncAt: c.lastSyncAt?.toISOString() ?? null,
            lastError: c.lastError,
            accounts: c.accounts.map((a) => ({ label: a.label, ibanMasked: a.ibanMasked })),
          })),
      },
      spotify: {
        enabled: spotifyEnabled(),
        link: spotify ? { plan: spotify.plan, lastCheckedAt: spotify.lastCheckedAt?.toISOString() ?? null, lastError: spotify.lastError } : null,
      },
    };
    res.json(state);
  }),
);

// ---- Bank ----

connectionsRouter.get(
  "/banks",
  requireAuth,
  asyncHandler(async (req, res) => {
    const country = z.string().length(2).toUpperCase().default("FR").parse(req.query.country ?? "FR");
    res.json({ banks: (await banksFor(country)).banks });
  }),
);

connectionsRouter.post(
  "/bank",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { bankName, country } = z.object({ bankName: z.string().min(1).max(120), country: z.string().length(2).toUpperCase() }).parse(req.body);
    const { maxValidity } = await banksFor(country);
    if (!maxValidity.has(bankName)) throw new HttpError(400, "UNKNOWN_BANK", "Unknown bank");
    const seconds = Math.min(maxValidity.get(bankName)!, CONSENT_DAYS * 86400);
    const validUntil = new Date(Date.now() + seconds * 1000 - 60_000);
    const state = crypto.randomBytes(24).toString("base64url");
    await prisma.bankConnection.create({ data: { userId: req.userId!, bankName, bankCountry: country, state, validUntil } });
    const { url } = await startAuth({ bankName, country, state, redirectUrl: `${env.APP_URL}/api/v1/connections/bank/callback`, validUntil });
    res.json({ url });
  }),
);

connectionsRouter.get(
  "/bank/callback",
  asyncHandler(async (req, res) => {
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const conn = state ? await prisma.bankConnection.findUnique({ where: { state } }) : null;
    if (!conn || conn.status !== "pending" || !code) return res.redirect(appRedirect("/settings/connections?bank=error"));
    try {
      const session = await createSession(code);
      await prisma.bankConnection.update({
        where: { id: conn.id },
        data: {
          state: null,
          sessionId: session.session_id,
          status: "active",
          validUntil: new Date(session.access.valid_until),
          accounts: {
            create: session.accounts.map((a) => ({
              providerAccountId: a.uid,
              label: a.name ?? null,
              currency: a.currency ?? null,
              ibanMasked: a.account_id?.iban ? `•••• ${a.account_id.iban.slice(-4)}` : null,
            })),
          },
        },
      });
      const summary = await syncBankConnection({ ...conn, status: "active", validUntil: new Date(session.access.valid_until) });
      const qs = new URLSearchParams({ bank: "ok", created: String(summary.created), updated: String(summary.updated), cancelled: String(summary.cancelled), skipped: String(summary.skippedForPlan) });
      res.redirect(appRedirect(`/settings/connections?${qs}`));
    } catch (err) {
      console.warn("[bank] callback failed", err instanceof Error ? err.message : err);
      await prisma.bankConnection.update({ where: { id: conn.id }, data: { status: "error", state: null, lastError: "connection failed" } }).catch(() => {});
      res.redirect(appRedirect("/settings/connections?bank=error"));
    }
  }),
);

connectionsRouter.post(
  "/bank/:id/sync",
  requireAuth,
  asyncHandler(async (req, res) => {
    const conn = await prisma.bankConnection.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!conn) throw new HttpError(404, "NOT_FOUND", "Connection not found");
    try {
      res.json({ summary: await syncBankConnection(conn) });
    } catch (err) {
      throw new HttpError(502, conn.validUntil && conn.validUntil < new Date() ? "BANK_EXPIRED" : "BANK_SYNC_FAILED", err instanceof Error ? err.message : "Sync failed");
    }
  }),
);

connectionsRouter.delete(
  "/bank/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const conn = await prisma.bankConnection.findFirst({ where: { id: req.params.id, userId: req.userId } });
    if (!conn) throw new HttpError(404, "NOT_FOUND", "Connection not found");
    if (conn.sessionId) await deleteSession(conn.sessionId).catch(() => {}); // also closes the consent at the bank
    await prisma.bankConnection.delete({ where: { id: conn.id } });
    // Subscriptions stay, but are no longer verified by the bank.
    await prisma.subscription.updateMany({ where: { userId: req.userId, source: "bank" }, data: { source: "manual" } });
    res.status(204).end();
  }),
);

// ---- Spotify ----

const STATE_TTL = "10m";

connectionsRouter.post(
  "/spotify",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!spotifyEnabled()) throw new HttpError(503, "SPOTIFY_DISABLED", "Spotify is not configured");
    const state = jwt.sign({ sub: req.userId, p: "spotify" }, env.JWT_ACCESS_SECRET, { expiresIn: STATE_TTL });
    const url = new URL("https://accounts.spotify.com/authorize");
    url.search = new URLSearchParams({
      client_id: env.SPOTIFY_CLIENT_ID!,
      response_type: "code",
      redirect_uri: spotifyCallbackUrl(),
      scope: "user-read-private", // gives the "product" field (premium / free)
      state,
    }).toString();
    res.json({ url: url.toString() });
  }),
);

connectionsRouter.get(
  "/spotify/callback",
  asyncHandler(async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    let userId: string | null = null;
    try {
      const p = jwt.verify(String(req.query.state ?? ""), env.JWT_ACCESS_SECRET) as { sub: string; p: string };
      if (p.p === "spotify") userId = p.sub;
    } catch {
      userId = null;
    }
    if (!userId || !code || !spotifyEnabled()) return res.redirect(appRedirect("/settings/connections?spotify=error"));
    try {
      const t = await exchangeSpotifyCode(code);
      const me = await fetchSpotifyProfile(t.access_token);
      const data = {
        externalId: me.id,
        accessToken: encrypt(t.access_token),
        refreshToken: t.refresh_token ? encrypt(t.refresh_token) : null,
        expiresAt: new Date(Date.now() + t.expires_in * 1000),
        plan: me.product,
        lastCheckedAt: new Date(),
        lastError: null,
      };
      await prisma.serviceLink.upsert({
        where: { userId_provider: { userId, provider: "spotify" } },
        update: data,
        create: { userId, provider: "spotify", ...data },
      });
      await applySpotifyPlan(userId, me.product);
      res.redirect(appRedirect(`/settings/connections?spotify=ok&plan=${encodeURIComponent(me.product ?? "unknown")}`));
    } catch (err) {
      console.warn("[spotify] callback failed", err instanceof Error ? err.message : err);
      res.redirect(appRedirect("/settings/connections?spotify=error"));
    }
  }),
);

connectionsRouter.post(
  "/spotify/check",
  requireAuth,
  asyncHandler(async (req, res) => {
    const link = await prisma.serviceLink.findUnique({ where: { userId_provider: { userId: req.userId!, provider: "spotify" } } });
    if (!link) throw new HttpError(404, "NOT_FOUND", "Spotify is not linked");
    await checkSpotifyLink(link);
    res.status(204).end();
  }),
);

connectionsRouter.delete(
  "/spotify",
  requireAuth,
  asyncHandler(async (req, res) => {
    await prisma.serviceLink.deleteMany({ where: { userId: req.userId, provider: "spotify" } });
    await prisma.subscription.updateMany({ where: { userId: req.userId, source: "spotify" }, data: { source: "manual" } });
    res.status(204).end();
  }),
);
