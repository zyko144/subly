import crypto from "node:crypto";
import { Router, type Response } from "express";
import { z } from "zod";
import { env, isProd } from "../lib/env.js";
import { asyncHandler } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { issueTokens } from "../lib/tokens.js";

/**
 * "Continue with Google" — OAuth 2.0 authorization-code flow, done server-side.
 * The callback URL goes through the web app's origin (APP_URL/api/...), so the session cookies are first-party.
 * Google console → OAuth client "Web application" → Authorized redirect URI: {APP_URL}/api/v1/auth/google/callback
 */
export const googleRouter = Router();

const STATE_COOKIE = "subly_oauth";
const enabled = () => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const callbackUrl = () => `${env.APP_URL}/api/v1/auth/google/callback`;

const startQuery = z.object({
  locale: z.enum(["fr", "en"]).optional(),
  tz: z.string().max(64).optional(),
});

interface OAuthState {
  state: string;
  locale?: string;
  tz?: string;
}

googleRouter.get("/config", (_req, res) => {
  res.json({ enabled: enabled() });
});

googleRouter.get("/", (req, res) => {
  if (!enabled()) return res.redirect(`${env.APP_URL}/login?error=google`);
  const { locale, tz } = startQuery.parse(req.query);
  const state = crypto.randomBytes(24).toString("base64url");
  const payload: OAuthState = { state, locale, tz };
  res.cookie(STATE_COOKIE, JSON.stringify(payload), {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax", // sent back on Google's top-level redirect to the callback
    maxAge: 10 * 60 * 1000,
    path: "/api/v1/auth/google",
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: callbackUrl(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  res.redirect(url.toString());
});

const isValidTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

function fail(res: Response, reason: string) {
  console.warn(`[google] sign-in failed: ${reason}`);
  res.redirect(`${env.APP_URL}/login?error=google`);
}

googleRouter.get(
  "/callback",
  asyncHandler(async (req, res) => {
    let saved: OAuthState | null = null;
    try {
      saved = JSON.parse(req.cookies?.[STATE_COOKIE] ?? "null") as OAuthState | null;
    } catch {
      saved = null;
    }
    res.clearCookie(STATE_COOKIE, { path: "/api/v1/auth/google" });

    const code = typeof req.query.code === "string" ? req.query.code : null;
    const state = typeof req.query.state === "string" ? req.query.state : null;
    if (!enabled() || !code || !state || !saved || saved.state !== state) return fail(res, "missing code or state mismatch");

    // Exchange the code. The ID token comes straight from Google over TLS, authenticated with our client secret,
    // so its claims can be trusted after checking audience, issuer, expiry and email verification.
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID!,
        client_secret: env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: callbackUrl(),
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenRes.ok) return fail(res, `token endpoint ${tokenRes.status}`);
    const { id_token } = (await tokenRes.json()) as { id_token?: string };
    const claims = id_token ? decodeJwtPayload(id_token) : null;
    if (
      !claims ||
      claims.aud !== env.GOOGLE_CLIENT_ID ||
      !["accounts.google.com", "https://accounts.google.com"].includes(String(claims.iss)) ||
      Number(claims.exp) * 1000 < Date.now() ||
      claims.email_verified !== true ||
      typeof claims.email !== "string" ||
      typeof claims.sub !== "string"
    ) {
      return fail(res, "invalid id token claims");
    }
    const googleId = claims.sub;
    const email = claims.email.toLowerCase();

    // 1. Known Google account → 2. existing email (Google verified it) → link → 3. new account.
    let user = await prisma.user.findUnique({ where: { googleId } });
    let isNew = false;
    if (!user) {
      const byEmail = await prisma.user.findUnique({ where: { email } });
      if (byEmail) {
        user = await prisma.user.update({ where: { id: byEmail.id }, data: { googleId } });
      } else {
        user = await prisma.user.create({
          data: {
            email,
            googleId,
            locale: saved.locale === "en" ? "en" : "fr",
            ...(saved.tz && isValidTimezone(saved.tz) ? { timezone: saved.tz } : {}),
          },
        });
        isNew = true;
      }
    }
    await issueTokens(res, user.id);
    res.redirect(`${env.APP_URL}${isNew ? "/onboarding" : "/"}`);
  }),
);

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const part = jwt.split(".")[1];
  if (!part) return null;
  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}
