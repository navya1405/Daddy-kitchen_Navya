-- AlterEnum
ALTER TYPE "MediaTarget" ADD VALUE 'offer';

-- CreateTable
CREATE TABLE "outlet_offers" (
    "id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "image_url" TEXT NOT NULL,
    "alt_text" TEXT,
    "click_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_user_id" UUID,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "deleted_by" UUID,

    CONSTRAINT "outlet_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "outlet_offers_outlet_id_is_active_sort_order_idx" ON "outlet_offers"("outlet_id", "is_active", "sort_order");

-- CreateIndex
CREATE INDEX "outlet_offers_public_lookup_idx" ON "outlet_offers"("outlet_id", "is_active", "deleted_at", "sort_order", "updated_at");

-- CreateIndex
CREATE INDEX "outlet_offers_created_by_user_id_idx" ON "outlet_offers"("created_by_user_id");

-- CreateIndex
CREATE INDEX "outlet_offers_updated_by_user_id_idx" ON "outlet_offers"("updated_by_user_id");

-- CreateIndex
CREATE INDEX "outlet_offers_deleted_at_idx" ON "outlet_offers"("deleted_at");

-- CreateIndex
CREATE INDEX "outlet_offers_deleted_by_idx" ON "outlet_offers"("deleted_by");

-- AddForeignKey
ALTER TABLE "outlet_offers" ADD CONSTRAINT "outlet_offers_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_offers" ADD CONSTRAINT "outlet_offers_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_offers" ADD CONSTRAINT "outlet_offers_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_offers" ADD CONSTRAINT "outlet_offers_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
