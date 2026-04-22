-- CreateEnum
CREATE TYPE "KitchenStatus" AS ENUM ('open', 'closed', 'pre_order_only');

-- AlterTable
ALTER TABLE "kitchens" ADD COLUMN     "status" "KitchenStatus" NOT NULL DEFAULT 'open';
