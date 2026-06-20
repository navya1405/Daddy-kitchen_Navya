-- Account-bind gift cards: link each card to the recipient's user account.
-- Gift cards hold real money, so redemption is restricted to this account;
-- they are not bearer codes usable by anyone holding the code.
ALTER TABLE "gift_cards" ADD COLUMN "recipient_user_id" UUID;

CREATE INDEX "gift_cards_recipient_user_id_idx" ON "gift_cards"("recipient_user_id");

ALTER TABLE "gift_cards" ADD CONSTRAINT "gift_cards_recipient_user_id_fkey" FOREIGN KEY ("recipient_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill: link existing cards to an active account by matching recipient email.
-- Cards whose recipient email has no active account stay unlinked and therefore
-- unredeemable (fail closed) until linked manually.
UPDATE "gift_cards" gc
SET "recipient_user_id" = u."id"
FROM "User" u
WHERE gc."recipient_email" IS NOT NULL
  AND lower(u."email") = lower(gc."recipient_email")
  AND u."deleted_at" IS NULL;
