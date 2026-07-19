-- CreateEnum
CREATE TYPE "OrderingOverride" AS ENUM ('open', 'closed');

-- AlterTable
ALTER TABLE "outlets"
ADD COLUMN "ordering_override" "OrderingOverride",
ADD COLUMN "ordering_override_until" TIMESTAMPTZ(6),
ADD COLUMN "ordering_override_reason" TEXT;
