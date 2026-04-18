-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "is_delivery_available" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_pickup_available" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "is_walk_in_available" BOOLEAN NOT NULL DEFAULT true;
