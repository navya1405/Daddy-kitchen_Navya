-- CreateIndex
CREATE INDEX "delivery_zones_serviceability_lookup_idx" ON "delivery_zones"("market", "type", "code", "is_active", "deleted_at");
