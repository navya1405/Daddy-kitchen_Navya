-- CreateEnum
CREATE TYPE "OrderItemStatus" AS ENUM ('pending', 'preparing', 'ready', 'dispatched', 'cancelled');

-- AlterTable
ALTER TABLE "kitchens" ADD COLUMN     "is_accepting_orders" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "status" "OrderItemStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "prepared_at" TIMESTAMP(3),
ADD COLUMN     "ready_at" TIMESTAMP(3),
ADD COLUMN     "dispatched_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "gift_cards" ADD COLUMN     "issued_at_outlet_id" UUID;

-- CreateIndex
CREATE INDEX "gift_cards_issued_at_outlet_id_idx" ON "gift_cards"("issued_at_outlet_id");

-- AddForeignKey
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_issued_at_outlet_id_fkey" FOREIGN KEY ("issued_at_outlet_id") REFERENCES "outlets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
