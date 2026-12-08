/**
 * Builds Subly for Vercel with the Build Output API (https://vercel.com/docs/build-output-api):
 *   - static/            the React PWA (apps/web/dist)
 *   - functions/api.func the Express API bundled into one file + the Prisma query compiler (WASM)
 *   - config.json        routing (/api/* → function, SPA fallback) and the daily reminders cron
 * Run from the repo root after `pnpm install`: `node scripts/vercel-build.mjs`
 */
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, ".vercel/output");
const run = (cmd) => execSync(cmd, { cwd: root, stdio: "inherit" });

rmSync(out, { recursive: true, force: true });

// 1. Web app
run("pnpm --filter @subly/web build");
cpSync(path.join(root, "apps/web/dist"), path.join(out, "static"), { recursive: true });

// 2. API function
const fn = path.join(out, "functions/api.func");
mkdirSync(fn, { recursive: true });
await build({
  entryPoints: [path.join(root, "apps/api/src/vercel.ts")],
  outfile: path.join(fn, "index.js"),
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  sourcemap: "linked",
  logLevel: "info",
  // Optional native/peer modules that the API never loads.
  external: ["pg-native", "@sentry/profiling-node"],
  footer: { js: "module.exports = module.exports.default ?? module.exports;" },
});

// The generated Prisma client loads its WASM query compiler and schema from the bundle's directory.
const requireFromApi = createRequire(path.join(root, "apps/api/package.json"));
const prismaClientDir = path.join(path.dirname(requireFromApi.resolve("@prisma/client/package.json")), "../../.prisma/client");
if (!existsSync(path.join(prismaClientDir, "query_compiler_bg.wasm"))) {
  throw new Error(`Generated Prisma client not found in ${prismaClientDir}: run "pnpm --filter @subly/api exec prisma generate"`);
}
for (const f of readdirSync(prismaClientDir)) {
  if (f.endsWith(".wasm") || f === "schema.prisma") cpSync(path.join(prismaClientDir, f), path.join(fn, f));
}
writeFileSync(
  path.join(fn, ".vc-config.json"),
  JSON.stringify({ runtime: "nodejs22.x", handler: "index.js", launcherType: "Nodejs", shouldAddHelpers: false, maxDuration: 60 }, null, 2),
);

// 3. Routing + cron
writeFileSync(
  path.join(out, "config.json"),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: "/sw.js", headers: { "cache-control": "no-cache" }, continue: true },
        { src: "/assets/(.*)", headers: { "cache-control": "public, max-age=31536000, immutable" }, continue: true },
        { src: "/api/(.*)", dest: "/api" },
        { handle: "filesystem" },
        { src: "/(.*)", dest: "/index.html" },
      ],
      // Daily at 08:00 UTC (09:00 in Paris in winter, 10:00 in summer). The job only sends between 9:00 and 21:00 local time.
      crons: [{ path: "/api/v1/cron/reminders", schedule: "0 8 * * *" }],
    },
    null,
    2,
  ),
);
console.log("✓ Vercel build output ready in .vercel/output");
