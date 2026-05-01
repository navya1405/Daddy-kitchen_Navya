-- CreateEnum
CREATE TYPE "OutletBannerPlacement" AS ENUM ('home_hero', 'home_offers');

-- CreateEnum
CREATE TYPE "OutletBannerStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateTable
CREATE TABLE "outlet_banners" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "placement" "OutletBannerPlacement" NOT NULL,
    "status" "OutletBannerStatus" NOT NULL DEFAULT 'draft',
    "image_url" TEXT NOT NULL,
    "mobile_image_url" TEXT,
    "alt_text" TEXT,
    "click_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_user_id" UUID,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outlet_banners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outlet_banners_outlet_id_placement_is_active_sort_order_idx" ON "outlet_banners"("outlet_id", "placement", "is_active", "sort_order");

-- CreateIndex
CREATE INDEX "outlet_banners_outlet_id_status_idx" ON "outlet_banners"("outlet_id", "status");

-- CreateIndex
CREATE INDEX "outlet_banners_starts_at_ends_at_idx" ON "outlet_banners"("starts_at", "ends_at");

-- CreateIndex
CREATE INDEX "outlet_banners_created_by_user_id_idx" ON "outlet_banners"("created_by_user_id");

-- CreateIndex
CREATE INDEX "outlet_banners_updated_by_user_id_idx" ON "outlet_banners"("updated_by_user_id");

-- AddForeignKey
ALTER TABLE "outlet_banners" ADD CONSTRAINT "outlet_banners_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_banners" ADD CONSTRAINT "outlet_banners_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_banners" ADD CONSTRAINT "outlet_banners_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
