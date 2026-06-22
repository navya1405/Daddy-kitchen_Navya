-- Add kitchen prep ETA captured by KDS when an order is accepted.
ALTER TABLE "orders" ADD COLUMN "prep_eta_minutes" INTEGER;
