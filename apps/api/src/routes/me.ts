import { Router } from "express";
import { updateMeSchema } from "@subly/shared";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { serializeUser } from "../lib/serialize.js";
import { clearAuthCookies } from "../lib/tokens.js";

export const meRouter = Router();

meRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) throw new HttpError(404, "NOT_FOUND", "User not found");
    res.json({ user: serializeUser(user) });
  }),
);

meRouter.patch(
  "/",
  asyncHandler(async (req, res) => {
    const input = updateMeSchema.parse(req.body);
    const user = await prisma.user.update({ where: { id: req.userId }, data: input });
    res.json({ user: serializeUser(user) });
  }),
);

// GDPR: account deletion cascades to all user data.
meRouter.delete(
  "/",
  asyncHandler(async (req, res) => {
    await prisma.user.delete({ where: { id: req.userId } });
    clearAuthCookies(res);
    res.status(204).end();
  }),
);
