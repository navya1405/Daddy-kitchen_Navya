-- CreateTable
CREATE TABLE "gift_card_denomination_configs" (
    "id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "currency_code" TEXT NOT NULL,
    "amounts_minor" INTEGER[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gift_card_denomination_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gift_card_denomination_configs_market_key" ON "gift_card_denomination_configs"("market");

-- CreateIndex
CREATE INDEX "gift_card_denomination_configs_market_is_active_idx" ON "gift_card_denomination_configs"("market", "is_active");
