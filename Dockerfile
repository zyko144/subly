# API + reminder worker image (one image, two services: see railway/*.json).
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# Prisma's postinstall needs the schema to generate the client.
COPY apps/api/prisma apps/api/prisma
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @subly/api build \
 && pnpm --filter @subly/api --prod deploy --legacy /out \
 && cd /out && npx prisma generate

FROM node:22-slim
# openssl: needed by Prisma's migration engine
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out ./
COPY --from=build /app/apps/api/dist ./dist
EXPOSE 4000
# Default: API (applies pending migrations first). The worker service overrides the start command.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
