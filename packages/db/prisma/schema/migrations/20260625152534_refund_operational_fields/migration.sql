-- AlterEnum
ALTER TYPE "RefundStatus" ADD VALUE 'initiated';

-- AlterTable
ALTER TABLE "refunds" ADD COLUMN     "attempt_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "failure_code" TEXT,
ADD COLUMN     "failure_message" TEXT,
ADD COLUMN     "idempotency_key" TEXT,
ADD COLUMN     "last_attempt_at" TIMESTAMP(3),
ADD COLUMN     "lock_token" TEXT,
ADD COLUMN     "locked_at" TIMESTAMP(3),
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "next_attempt_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "refunds_order_id_status_idx" ON "refunds"("order_id", "status");

-- CreateIndex
CREATE INDEX "refunds_status_next_attempt_at_created_at_idx" ON "refunds"("status", "next_attempt_at", "created_at");

-- CreateIndex
CREATE INDEX "refunds_gateway_reference_idx" ON "refunds"("gateway_reference");
