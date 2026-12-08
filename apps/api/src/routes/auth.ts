import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { loginSchema, registerSchema } from "@subly/shared";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { serializeUser } from "../lib/serialize.js";
import {
  clearAuthCookies,
  consumeRefreshToken,
  issueTokens,
  REFRESH_COOKIE,
  revokeRefreshToken,
} from "../lib/tokens.js";

export const authRouter = Router();

const isValidTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

authRouter.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new HttpError(409, "EMAIL_TAKEN", "An account already exists with this email");
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 12),
        locale: input.locale ?? "fr",
        // Reminders are sent at 9:00 in the user's own timezone.
        ...(input.timezone && isValidTimezone(input.timezone) ? { timezone: input.timezone } : {}),
      },
    });
    await issueTokens(res, user.id);
    res.status(201).json({ user: serializeUser(user) });
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const ok = user?.passwordHash ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !ok) throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong email or password");
    await issueTokens(res, user.id);
    res.json({ user: serializeUser(user) });
  }),
);

authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    const userId = token ? await consumeRefreshToken(token) : null;
    if (!userId) {
      clearAuthCookies(res);
      throw new HttpError(401, "UNAUTHORIZED", "Session expired");
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "Session expired");
    await issueTokens(res, user.id);
    res.json({ user: serializeUser(user) });
  }),
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) await revokeRefreshToken(token);
    clearAuthCookies(res);
    res.status(204).end();
  }),
);
