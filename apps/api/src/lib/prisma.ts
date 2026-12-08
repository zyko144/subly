import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

// `?schema=...` in DATABASE_URL picks the Postgres schema (e.g. a dedicated "subly" schema in a shared database).
const schema = new URL(env.DATABASE_URL).searchParams.get("schema") ?? undefined;

export const prisma = new PrismaClient({
  adapter: new PrismaPg(
    {
      connectionString: env.DATABASE_URL,
      // Serverless: few connections per instance, the pooler (Supabase/Neon) does the rest.
      max: process.env.VERCEL ? 3 : 10,
    },
    { schema },
  ),
});
