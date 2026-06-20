ALTER TABLE "notifications" ADD COLUMN "idempotency_key" TEXT;

CREATE UNIQUE INDEX "notifications_idempotency_key_key" ON "notifications"("idempotency_key");
