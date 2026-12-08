import crypto from "node:crypto";
import type { Response } from "express";
import jwt from "jsonwebtoken";
import { env, isProd } from "./env.js";
import { prisma } from "./prisma.js";

const ACCESS_TTL_SEC = 15 * 60;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const ACCESS_COOKIE = "subly_at";
export const REFRESH_COOKIE = "subly_rt";

const cookieBase = { httpOnly: true, secure: isProd, sameSite: "lax" as const };

const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export function verifyAccessToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string };
    return payload.sub;
  } catch {
    return null;
  }
}

/** Issues a new access token + a rotating refresh token (stored hashed in DB). */
export async function issueTokens(res: Response, userId: string) {
  const access = jwt.sign({ sub: userId }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL_SEC });
  const refresh = crypto.randomBytes(48).toString("hex");
  await prisma.refreshToken.create({
    data: { userId, tokenHash: hash(refresh), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
  });
  res.cookie(ACCESS_COOKIE, access, { ...cookieBase, maxAge: ACCESS_TTL_SEC * 1000, path: "/" });
  res.cookie(REFRESH_COOKIE, refresh, { ...cookieBase, maxAge: REFRESH_TTL_MS, path: "/api/v1/auth" });
}

/** Consumes a refresh token (one-time use) and returns its user id, or null if invalid/expired. */
export async function consumeRefreshToken(token: string): Promise<string | null> {
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!record) return null;
  await prisma.refreshToken.delete({ where: { id: record.id } });
  if (record.expiresAt < new Date()) return null;
  return record.userId;
}

export async function revokeRefreshToken(token: string) {
  await prisma.refreshToken.deleteMany({ where: { tokenHash: hash(token) } });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...cookieBase, path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...cookieBase, path: "/api/v1/auth" });
}
