-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "cancel_detected_at" TIMESTAMPTZ,
ADD COLUMN     "last_charge_date" DATE,
ADD COLUMN     "merchant_key" TEXT,
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'manual',
ADD COLUMN     "verified_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "bank_connections" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'enablebanking',
    "state" TEXT,
    "session_id" TEXT,
    "bank_name" TEXT NOT NULL,
    "bank_country" CHAR(2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "valid_until" TIMESTAMPTZ,
    "last_sync_at" TIMESTAMPTZ,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" UUID NOT NULL,
    "connection_id" UUID NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "label" TEXT,
    "iban_masked" TEXT,
    "currency" CHAR(3),

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_links" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "plan" TEXT,
    "last_checked_at" TIMESTAMPTZ,
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bank_connections_state_key" ON "bank_connections"("state");

-- CreateIndex
CREATE UNIQUE INDEX "bank_connections_session_id_key" ON "bank_connections"("session_id");

-- CreateIndex
CREATE INDEX "bank_connections_user_id_idx" ON "bank_connections"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_connection_id_provider_account_id_key" ON "bank_accounts"("connection_id", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "service_links_user_id_provider_key" ON "service_links"("user_id", "provider");

-- AddForeignKey
ALTER TABLE "bank_connections" ADD CONSTRAINT "bank_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "bank_connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_links" ADD CONSTRAINT "service_links_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

