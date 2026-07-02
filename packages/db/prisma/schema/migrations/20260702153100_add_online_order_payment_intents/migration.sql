-- CreateTable
CREATE TABLE "online_order_payment_intents" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "order_id" UUID,
    "market" "Market" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'pending',
    "gateway" TEXT NOT NULL,
    "amount_minor" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL,
    "gateway_reference" TEXT,
    "client_secret" TEXT,
    "external_reference" TEXT,
    "request_json" JSONB NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "failure_code" TEXT,
    "failure_message" TEXT,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "online_order_payment_intents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "online_order_payment_intents_order_id_key" ON "online_order_payment_intents"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "online_order_payment_intents_market_idempotency_key_key" ON "online_order_payment_intents"("market", "idempotency_key");

-- CreateIndex
CREATE INDEX "online_order_payment_intents_user_id_created_at_idx" ON "online_order_payment_intents"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "online_order_payment_intents_gateway_reference_idx" ON "online_order_payment_intents"("gateway_reference");

-- CreateIndex
CREATE INDEX "online_order_payment_intents_market_status_idx" ON "online_order_payment_intents"("market", "status");
