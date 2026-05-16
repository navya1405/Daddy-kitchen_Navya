-- CreateTable
CREATE TABLE "order_idempotency_keys" (
    "id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "order_id" UUID,
    "response_json" JSONB,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_idempotency_keys_market_key_key" ON "order_idempotency_keys"("market", "key");

-- CreateIndex
CREATE INDEX "order_idempotency_keys_order_id_idx" ON "order_idempotency_keys"("order_id");

-- CreateIndex
CREATE INDEX "order_idempotency_keys_expires_at_idx" ON "order_idempotency_keys"("expires_at");
