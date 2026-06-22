-- AlterTable
ALTER TABLE "promo_codes" ADD COLUMN     "club_max_orders" INTEGER,
ADD COLUMN     "club_min_orders" INTEGER,
ADD COLUMN     "club_tag" TEXT,
ADD COLUMN     "club_visible" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "promo_codes_market_club_visible_is_active_idx" ON "promo_codes"("market", "club_visible", "is_active");
