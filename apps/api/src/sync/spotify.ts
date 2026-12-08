import type { ServiceLink } from "@prisma/client";
import { decrypt, encrypt } from "../lib/crypto.js";
import { env } from "../lib/env.js";
import { prisma } from "../lib/prisma.js";
import { toIsoDate } from "../lib/serialize.js";
import { advanceBillingDate } from "@subly/shared";
import { sendPush } from "../reminders/senders.js";

// Since February 2026, Spotify no longer returns the "product" (premium/free) field to Development Mode apps.
// The link is only useful for an app granted Extended Quota Mode: set SPOTIFY_EXTENDED_QUOTA=true once approved.
export const spotifyEnabled = () =>
  !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET && process.env.SPOTIFY_EXTENDED_QUOTA === "true");
export const spotifyCallbackUrl = () => `${env.APP_URL}/api/v1/connections/spotify/callback`;

const basicAuth = () => `Basic ${Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString("base64")}`;

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Spotify token ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as TokenResponse;
}

export const exchangeSpotifyCode = (code: string) =>
  tokenRequest({ grant_type: "authorization_code", code, redirect_uri: spotifyCallbackUrl() });

export async function fetchSpotifyProfile(accessToken: string): Promise<{ id: string; product: string | null }> {
  const res = await fetch("https://api.spotify.com/v1/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Spotify /me ${res.status}`);
  const me = (await res.json()) as { id: string; product?: string };
  return { id: me.id, product: me.product ?? null };
}

async function validAccessToken(link: ServiceLink): Promise<string> {
  if (link.expiresAt.getTime() - Date.now() > 60_000) return decrypt(link.accessToken);
  if (!link.refreshToken) throw new Error("Spotify session expired: reconnect");
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: decrypt(link.refreshToken) });
  await prisma.serviceLink.update({
    where: { id: link.id },
    data: {
      accessToken: encrypt(t.access_token),
      ...(t.refresh_token ? { refreshToken: encrypt(t.refresh_token) } : {}),
      expiresAt: new Date(Date.now() + t.expires_in * 1000),
    },
  });
  return t.access_token;
}

/**
 * Mirrors the Spotify plan onto the user's Spotify subscription:
 * premium → active and verified (created if missing); free → cancelled, with a notification.
 * Spotify reports "premium" for every paid plan (Individual, Duo, Family, Student).
 */
export async function applySpotifyPlan(userId: string, plan: string | null) {
  // Unknown plan (field not returned): never guess, change nothing.
  if (!plan) return;
  const catalog = await prisma.catalogService.findUnique({ where: { slug: "spotify" } });
  const sub = await prisma.subscription.findFirst({
    where: { userId, OR: [{ merchantKey: "spotify" }, ...(catalog ? [{ catalogId: catalog.id }] : [])] },
    orderBy: { createdAt: "desc" },
  });
  const now = new Date();
  const premium = plan === "premium";

  if (premium) {
    if (sub) {
      await prisma.subscription.update({
        where: { id: sub.id },
        data: {
          source: "spotify",
          merchantKey: "spotify",
          verifiedAt: now,
          ...(sub.status !== "active" ? { status: "active", statusChangedAt: now, cancelDetectedAt: null } : {}),
        },
      });
    } else {
      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      const today = toIsoDate(now);
      const day = Number(today.slice(8, 10));
      await prisma.subscription.create({
        data: {
          userId,
          catalogId: catalog?.id ?? null,
          name: "Spotify",
          amountCents: catalog?.defaultAmountCents ?? 1214,
          currency: "EUR",
          billingCycle: "monthly",
          billingDay: day,
          nextBillingDate: new Date(`${advanceBillingDate(today, "monthly", day)}T00:00:00Z`),
          category: "music",
          remindDaysBefore: user.defaultRemindDays,
          source: "spotify",
          merchantKey: "spotify",
          verifiedAt: now,
          notes: "Ajouté via la connexion Spotify : vérifie le montant et la date de prélèvement.",
          priceHistory: { create: { amountCents: catalog?.defaultAmountCents ?? 1214 } },
        },
      });
    }
    return;
  }

  if (sub && sub.status === "active") {
    const updated = await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: "cancelled", statusChangedAt: now, cancelDetectedAt: now, verifiedAt: now, source: "spotify" },
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { locale: true } });
    const fr = user.locale !== "en";
    await sendPush(userId, {
      title: fr ? "Spotify : résiliation détectée" : "Spotify: cancellation detected",
      body: fr ? "Ton compte Spotify est repassé en gratuit. L'abonnement est marqué « Résilié »." : "Your Spotify account is back to free. The subscription is marked as cancelled.",
      url: `/subscriptions/${updated.id}`,
      tag: `cancel-${updated.id}`,
    }).catch(() => 0);
  }
}

export async function checkSpotifyLink(link: ServiceLink) {
  try {
    const token = await validAccessToken(link);
    const { product } = await fetchSpotifyProfile(token);
    await prisma.serviceLink.update({ where: { id: link.id }, data: { plan: product, lastCheckedAt: new Date(), lastError: null } });
    await applySpotifyPlan(link.userId, product);
  } catch (err) {
    await prisma.serviceLink.update({
      where: { id: link.id },
      data: { lastError: err instanceof Error ? err.message.slice(0, 300) : "check failed", lastCheckedAt: new Date() },
    });
    throw err;
  }
}

export async function checkAllSpotify(): Promise<{ checked: number; failed: number }> {
  const links = await prisma.serviceLink.findMany({ where: { provider: "spotify" } });
  let checked = 0;
  let failed = 0;
  for (const l of links) {
    try {
      await checkSpotifyLink(l);
      checked++;
    } catch {
      failed++;
    }
  }
  return { checked, failed };
}
