/** Express app, shared by the Node server (index.ts) and the Vercel function (vercel.ts). */
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./lib/env.js";
import { errorHandler, HttpError } from "./lib/errors.js";
import { requireAuth } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { billingRouter, stripeWebhook } from "./routes/billing.js";
import { exportRouter } from "./routes/export.js";
import { requirePremium } from "./middleware/premium.js";
import { catalogRouter } from "./routes/catalog.js";
import { meRouter } from "./routes/me.js";
import { connectionsRouter } from "./routes/connections.js";
import { pushRouter } from "./routes/push.js";
import { passwordRouter } from "./routes/password.js";
import { googleRouter } from "./routes/google.js";
import { statsRouter } from "./routes/stats.js";
import { subscriptionsRouter } from "./routes/subscriptions.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
// Stripe needs the raw body to verify signatures: mount its webhook before the JSON parser.
app.use("/api/v1/webhooks/stripe", stripeWebhook);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get(["/health", "/api/v1/health"], (_req, res) => {
  res.json({ ok: true });
});

// Scheduled reminders when hosted on Vercel (Vercel Cron calls this with "Authorization: Bearer $CRON_SECRET").
// On a server, `pnpm worker` does the same job every hour.
app.get("/api/v1/cron/reminders", async (req, res, next) => {
  try {
    if (!env.CRON_SECRET || req.header("authorization") !== `Bearer ${env.CRON_SECRET}`) {
      throw new HttpError(401, "UNAUTHORIZED", "Invalid cron secret");
    }
    const { runDailyJobs } = await import("./jobs.js");
    res.json(await runDailyJobs());
  } catch (err) {
    next(err);
  }
});

const api = express.Router();
api.use("/auth", authRouter);
api.use("/auth/password", passwordRouter);
api.use("/auth/google", googleRouter);
api.use("/me", requireAuth, meRouter);
api.use("/catalog", requireAuth, catalogRouter);
api.use("/subscriptions", requireAuth, subscriptionsRouter);
api.use("/stats", requireAuth, statsRouter);
api.use("/push", requireAuth, pushRouter);
api.use("/billing", requireAuth, billingRouter);
api.use("/export", requireAuth, requirePremium, exportRouter);
api.use("/connections", connectionsRouter); // auth per route: callbacks come from the bank / Spotify
api.use((_req, _res, next) => next(new HttpError(404, "NOT_FOUND", "Route not found")));

app.use("/api/v1", api);
app.use(errorHandler);

export default app;
