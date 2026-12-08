import * as Sentry from "@sentry/node";
import { env } from "./env.js";

/** Error tracking, enabled only when SENTRY_DSN is set. Import this module first in each entry point. */
export const sentryEnabled = !!env.SENTRY_DSN;

if (sentryEnabled) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 0,
  });
}

export function captureError(err: unknown, context?: Record<string, unknown>) {
  if (sentryEnabled) Sentry.captureException(err, context ? { extra: context } : undefined);
}
