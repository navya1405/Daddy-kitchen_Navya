-- CreateEnum
CREATE TYPE "MediaTarget" AS ENUM ('menu_item_image', 'brand_logo', 'banner', 'banner_mobile', 'review_photo', 'export', 'invoice', 'audit_export');

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "market" "Market" NOT NULL,
    "target" "MediaTarget" NOT NULL,
    "entity_id" UUID,
    "object_key" TEXT NOT NULL,
    "cdn_url" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "uploaded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "uploaded_by_user_id" UUID,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_object_key_key" ON "media_assets"("object_key");

-- CreateIndex
CREATE INDEX "media_assets_market_target_idx" ON "media_assets"("market", "target");

-- CreateIndex
CREATE INDEX "media_assets_entity_id_idx" ON "media_assets"("entity_id");

-- CreateIndex
CREATE INDEX "media_assets_uploaded_by_user_id_idx" ON "media_assets"("uploaded_by_user_id");

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
