-- AlterTable
ALTER TABLE "gift_cards" ADD COLUMN     "recipient_user_id" UUID;

-- CreateIndex
CREATE INDEX "gift_cards_recipient_user_id_idx" ON "gift_cards"("recipient_user_id");

-- AddForeignKey
ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill: account-bind existing gift cards by matching the recipient email to
-- an active account. Cards whose recipient email has no active account stay
-- unlinked and therefore unredeemable (fail closed) until linked manually.
UPDATE "gift_cards" gc
SET "recipient_user_id" = u."id"
FROM "users" u
WHERE gc."recipient_email" IS NOT NULL
  AND lower(u."email") = lower(gc."recipient_email")
  AND u."deleted_at" IS NULL;
