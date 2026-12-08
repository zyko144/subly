import bcrypt from "bcryptjs";
import { Router } from "express";
import { changeEmailSchema, changePasswordSchema, updateMeSchema } from "@subly/shared";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import { serializeUser } from "../lib/serialize.js";
import { clearAuthCookies, issueTokens } from "../lib/tokens.js";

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

meRouter.patch(
  "/password",
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    // Google-only accounts have no password yet and can set one directly.
    if (user.passwordHash && !(await bcrypt.compare(currentPassword ?? "", user.passwordHash))) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong current password");
    }
    const [updated] = await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } }),
      prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
    ]);
    await issueTokens(res, user.id); // keep this device signed in, sign out the others
    res.json({ user: serializeUser(updated) });
  }),
);

meRouter.patch(
  "/email",
  asyncHandler(async (req, res) => {
    const { email, password } = changeEmailSchema.parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
    if (user.passwordHash && !(await bcrypt.compare(password ?? "", user.passwordHash))) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong password");
    }
    if (email !== user.email && (await prisma.user.findUnique({ where: { email } }))) {
      throw new HttpError(409, "EMAIL_TAKEN", "An account already exists with this email");
    }
    const updated = await prisma.user.update({ where: { id: user.id }, data: { email } });
    if (updated.stripeCustomerId) {
      // Keep Stripe receipts going to the new address (best effort).
      const { billingEnabled, stripe } = await import("../lib/stripe.js");
      if (billingEnabled()) await stripe().customers.update(updated.stripeCustomerId, { email }).catch(() => {});
    }
    res.json({ user: serializeUser(updated) });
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
