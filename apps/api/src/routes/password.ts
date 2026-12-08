import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { forgotPasswordSchema, resetPasswordSchema } from "@subly/shared";
import { emailLayout } from "../lib/emailLayout.js";
import { env } from "../lib/env.js";
import { asyncHandler, HttpError } from "../lib/errors.js";
import { sendMail } from "../lib/mailer.js";
import { prisma } from "../lib/prisma.js";
import { serializeUser } from "../lib/serialize.js";
import { issueTokens } from "../lib/tokens.js";

export const passwordRouter = Router();

const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour
const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

/**
 * Always answers 204, whether or not the email exists, so the endpoint can't be used to find accounts.
 * Also lets Google-only accounts set a password.
 */
passwordRouter.post(
  "/forgot",
  limiter,
  asyncHandler(async (req, res) => {
    const { email } = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = crypto.randomBytes(32).toString("base64url");
      await prisma.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } }); // only the latest link works
      await prisma.passwordReset.create({
        data: { userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
      });
      const fr = user.locale !== "en";
      const { html, text } = emailLayout({
        title: fr ? "Réinitialiser votre mot de passe" : "Reset your password",
        body: fr
          ? "Cliquez sur le bouton pour choisir un nouveau mot de passe. Le lien est valable 1 heure."
          : "Click the button to choose a new password. The link is valid for 1 hour.",
        ctaLabel: fr ? "Choisir un mot de passe" : "Choose a password",
        ctaUrl: `${env.APP_URL}/reset-password?token=${token}`,
        footer: fr
          ? "Vous n'êtes pas à l'origine de cette demande ? Ignorez cet email, votre mot de passe ne change pas."
          : "Didn't ask for this? Ignore this email, your password stays the same.",
      });
      await sendMail(user.email, fr ? "Votre lien Subly" : "Your Subly link", html, text);
    }
    res.status(204).end();
  }),
);

passwordRouter.post(
  "/reset",
  limiter,
  asyncHandler(async (req, res) => {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const reset = await prisma.passwordReset.findUnique({ where: { tokenHash: hash(token) } });
    if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
      throw new HttpError(400, "INVALID_RESET_TOKEN", "This link is invalid or has expired");
    }
    const [user] = await prisma.$transaction([
      prisma.user.update({ where: { id: reset.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
      prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
      prisma.refreshToken.deleteMany({ where: { userId: reset.userId } }), // sign out every other device
    ]);
    await issueTokens(res, user.id);
    res.json({ user: serializeUser(user) });
  }),
);
