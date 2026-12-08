import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z
    .string()
    .default(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:5173"),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // Public URL of the web app, used in email links and OAuth redirects. On Vercel it defaults to the production URL.
  APP_URL: z
    .string()
    .url()
    .default(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:5173"),
  // Secret for the Vercel Cron call to /api/v1/cron/reminders.
  CRON_SECRET: z.string().optional(),
  // Web Push (generate with: pnpm --filter @subly/api vapid). Push is disabled when missing.
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:contact@subly.app"),
  // Email via Resend. Emails are logged instead of sent when missing.
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Subly <rappels@subly.app>"),
  // Google sign-in (optional). The button is hidden when missing.
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // Bank connection via Enable Banking (optional): application id + RSA private key (PEM, "\n" allowed).
  ENABLE_BANKING_APP_ID: z.string().optional(),
  ENABLE_BANKING_PRIVATE_KEY: z.string().optional(),
  // Spotify account link (optional).
  SPOTIFY_CLIENT_ID: z.string().optional(),
  SPOTIFY_CLIENT_SECRET: z.string().optional(),
  // Key for encrypting third-party tokens at rest (32+ chars). Defaults to a key derived from JWT_REFRESH_SECRET.
  TOKEN_ENCRYPTION_KEY: z.string().min(32).optional(),
  // Error tracking (optional).
  SENTRY_DSN: z.string().optional(),
  // Stripe (Premium). Billing routes answer 503 when missing.
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_MONTHLY: z.string().optional(),
  STRIPE_PRICE_YEARLY: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
