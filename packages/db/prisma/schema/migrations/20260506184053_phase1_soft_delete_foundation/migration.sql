-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "customer_profiles" ADD COLUMN     "anonymized_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "delivery_partner_profiles" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "delivery_zones" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "gift_cards" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "kitchens" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "media_assets" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "outlet_banners" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "outlets" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "promo_codes" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "saved_addresses" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "staff_profiles" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "user_memberships" ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "anonymized_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN     "deleted_by" UUID;

-- CreateIndex
CREATE INDEX "brands_deleted_at_idx" ON "brands"("deleted_at");

-- CreateIndex
CREATE INDEX "brands_deleted_by_idx" ON "brands"("deleted_by");

-- CreateIndex
CREATE INDEX "categories_deleted_at_idx" ON "categories"("deleted_at");

-- CreateIndex
CREATE INDEX "categories_deleted_by_idx" ON "categories"("deleted_by");

-- CreateIndex
CREATE INDEX "customer_profiles_deleted_at_idx" ON "customer_profiles"("deleted_at");

-- CreateIndex
CREATE INDEX "customer_profiles_deleted_by_idx" ON "customer_profiles"("deleted_by");

-- CreateIndex
CREATE INDEX "customer_profiles_anonymized_at_idx" ON "customer_profiles"("anonymized_at");

-- CreateIndex
CREATE INDEX "delivery_partner_profiles_deleted_at_idx" ON "delivery_partner_profiles"("deleted_at");

-- CreateIndex
CREATE INDEX "delivery_partner_profiles_deleted_by_idx" ON "delivery_partner_profiles"("deleted_by");

-- CreateIndex
CREATE INDEX "delivery_zones_deleted_at_idx" ON "delivery_zones"("deleted_at");

-- CreateIndex
CREATE INDEX "delivery_zones_deleted_by_idx" ON "delivery_zones"("deleted_by");

-- CreateIndex
CREATE INDEX "gift_cards_deleted_at_idx" ON "gift_cards"("deleted_at");

-- CreateIndex
CREATE INDEX "gift_cards_deleted_by_idx" ON "gift_cards"("deleted_by");

-- CreateIndex
CREATE INDEX "kitchens_deleted_at_idx" ON "kitchens"("deleted_at");

-- CreateIndex
CREATE INDEX "kitchens_deleted_by_idx" ON "kitchens"("deleted_by");

-- CreateIndex
CREATE INDEX "media_assets_deleted_at_idx" ON "media_assets"("deleted_at");

-- CreateIndex
CREATE INDEX "media_assets_deleted_by_idx" ON "media_assets"("deleted_by");

-- CreateIndex
CREATE INDEX "menu_items_deleted_at_idx" ON "menu_items"("deleted_at");

-- CreateIndex
CREATE INDEX "menu_items_deleted_by_idx" ON "menu_items"("deleted_by");

-- CreateIndex
CREATE INDEX "outlet_banners_deleted_at_idx" ON "outlet_banners"("deleted_at");

-- CreateIndex
CREATE INDEX "outlet_banners_deleted_by_idx" ON "outlet_banners"("deleted_by");

-- CreateIndex
CREATE INDEX "outlets_deleted_at_idx" ON "outlets"("deleted_at");

-- CreateIndex
CREATE INDEX "outlets_deleted_by_idx" ON "outlets"("deleted_by");

-- CreateIndex
CREATE INDEX "promo_codes_deleted_at_idx" ON "promo_codes"("deleted_at");

-- CreateIndex
CREATE INDEX "promo_codes_deleted_by_idx" ON "promo_codes"("deleted_by");

-- CreateIndex
CREATE INDEX "saved_addresses_deleted_at_idx" ON "saved_addresses"("deleted_at");

-- CreateIndex
CREATE INDEX "saved_addresses_deleted_by_idx" ON "saved_addresses"("deleted_by");

-- CreateIndex
CREATE INDEX "staff_profiles_deleted_at_idx" ON "staff_profiles"("deleted_at");

-- CreateIndex
CREATE INDEX "staff_profiles_deleted_by_idx" ON "staff_profiles"("deleted_by");

-- CreateIndex
CREATE INDEX "user_memberships_deleted_at_idx" ON "user_memberships"("deleted_at");

-- CreateIndex
CREATE INDEX "user_memberships_deleted_by_idx" ON "user_memberships"("deleted_by");

-- CreateIndex
CREATE INDEX "users_deleted_at_idx" ON "users"("deleted_at");

-- CreateIndex
CREATE INDEX "users_deleted_by_idx" ON "users"("deleted_by");

-- CreateIndex
CREATE INDEX "users_anonymized_at_idx" ON "users"("anonymized_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_addresses" ADD CONSTRAINT "saved_addresses_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_profiles" ADD CONSTRAINT "staff_profiles_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_partner_profiles" ADD CONSTRAINT "delivery_partner_profiles_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_banners" ADD CONSTRAINT "outlet_banners_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchens" ADD CONSTRAINT "kitchens_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zones" ADD CONSTRAINT "delivery_zones_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_memberships" ADD CONSTRAINT "user_memberships_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promo_codes" ADD CONSTRAINT "promo_codes_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
