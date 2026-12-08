import type { RequestHandler } from "express";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";

/** Blocks the route for free accounts (after requireAuth). */
export const requirePremium: RequestHandler = asyncHandler(async (req, _res, next) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { plan: true } });
  if (user?.plan !== "premium") throw new HttpError(403, "PREMIUM_REQUIRED", "This feature is part of Premium");
  next();
});
