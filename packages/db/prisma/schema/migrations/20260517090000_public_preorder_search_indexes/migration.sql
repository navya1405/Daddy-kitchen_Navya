-- Improve public catalog/preorder search and slot-filtered menu reads.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "menu_items_public_search_name_trgm_idx"
    ON "menu_items" USING GIN ("name" gin_trgm_ops)
    WHERE "deleted_at" IS NULL AND "is_active" = true AND "is_available" = true;

CREATE INDEX "menu_items_public_search_description_trgm_idx"
    ON "menu_items" USING GIN ("description" gin_trgm_ops)
    WHERE "deleted_at" IS NULL AND "is_active" = true AND "is_available" = true AND "description" IS NOT NULL;

CREATE INDEX "menu_items_public_preorder_dates_idx"
    ON "menu_items"("kitchen_id", "is_active", "deleted_at", "is_available", "available_from_date", "available_to_date");
