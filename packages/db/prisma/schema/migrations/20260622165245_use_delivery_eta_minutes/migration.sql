/*
  Warnings:

  - You are about to drop the column `estimated_delivery_at` on the `delivery_assignments` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "delivery_assignments" DROP COLUMN "estimated_delivery_at",
ADD COLUMN     "estimated_delivery_minutes" INTEGER;
