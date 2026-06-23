-- CreateEnum
CREATE TYPE "GiftCardPurchaseStatus" AS ENUM ('pending', 'paid', 'failed');

-- CreateTable
CREATE TABLE "gift_card_purchases" (
    "id" UUID NOT NULL,
    "purchaser_user_id" UUID,
    "recipient_user_id" UUID,
    "recipient_name" TEXT,
    "recipient_email" TEXT,
    "message" TEXT,
    "amount_minor" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL,
    "market" "Market" NOT NULL,
    "status" "GiftCardPurchaseStatus" NOT NULL DEFAULT 'pending',
    "gateway" TEXT NOT NULL,
    "gateway_reference" TEXT,
    "gift_card_id" UUID,
    "paid_at" TIMESTAMP(3),
    "failure_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gift_card_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gift_card_purchases_gift_card_id_key" ON "gift_card_purchases"("gift_card_id");

-- CreateIndex
CREATE INDEX "gift_card_purchases_purchaser_user_id_created_at_idx" ON "gift_card_purchases"("purchaser_user_id", "created_at");

-- CreateIndex
CREATE INDEX "gift_card_purchases_recipient_user_id_idx" ON "gift_card_purchases"("recipient_user_id");

-- CreateIndex
CREATE INDEX "gift_card_purchases_gateway_reference_idx" ON "gift_card_purchases"("gateway_reference");

-- CreateIndex
CREATE INDEX "gift_card_purchases_market_status_idx" ON "gift_card_purchases"("market", "status");

-- AddForeignKey
ALTER TABLE "gift_card_purchases" ADD CONSTRAINT "gift_card_purchases_purchaser_user_id_fkey" FOREIGN KEY ("purchaser_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_purchases" ADD CONSTRAINT "gift_card_purchases_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_purchases" ADD CONSTRAINT "gift_card_purchases_gift_card_id_fkey" FOREIGN KEY ("gift_card_id") REFERENCES "gift_cards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
