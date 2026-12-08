import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./lib/env.js";
import { errorHandler, HttpError } from "./lib/errors.js";
import { requireAuth } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { catalogRouter } from "./routes/catalog.js";
import { meRouter } from "./routes/me.js";
import { pushRouter } from "./routes/push.js";
import { statsRouter } from "./routes/stats.js";
import { subscriptionsRouter } from "./routes/subscriptions.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const api = express.Router();
api.use("/auth", authRouter);
api.use("/me", requireAuth, meRouter);
api.use("/catalog", requireAuth, catalogRouter);
api.use("/subscriptions", requireAuth, subscriptionsRouter);
api.use("/stats", requireAuth, statsRouter);
api.use("/push", requireAuth, pushRouter);
api.use((_req, _res, next) => next(new HttpError(404, "NOT_FOUND", "Route not found")));

app.use("/api/v1", api);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Subly API listening on http://localhost:${env.PORT}`);
});
