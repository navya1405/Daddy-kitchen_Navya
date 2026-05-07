-- Phase 1 follow-up: add partial unique indexes for active rows.
--
-- These indexes are redundant while the original unique constraints remain in
-- place. In Phase 2, after soft-delete behavior is fully wired, the original
-- *_key constraints can be dropped so identifiers become reusable once rows are
-- soft-deleted.

-- Tier C
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_active_key"
    ON "users"("email") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "customer_profiles_user_id_active_key"
    ON "customer_profiles"("user_id") WHERE "deleted_at" IS NULL;

-- Tier B
CREATE UNIQUE INDEX IF NOT EXISTS "brands_code_active_key"
    ON "brands"("code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "brands_slug_active_key"
    ON "brands"("slug") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "outlets_code_active_key"
    ON "outlets"("code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "kitchens_outlet_id_brand_id_active_key"
    ON "kitchens"("outlet_id", "brand_id") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "kitchens_outlet_id_slug_active_key"
    ON "kitchens"("outlet_id", "slug") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "delivery_zones_outlet_id_code_active_key"
    ON "delivery_zones"("outlet_id", "code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "user_memberships_user_id_role_outlet_id_active_key"
    ON "user_memberships"("user_id", "role", "outlet_id") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "categories_kitchen_id_slug_active_key"
    ON "categories"("kitchen_id", "slug") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "menu_items_kitchen_id_slug_active_key"
    ON "menu_items"("kitchen_id", "slug") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "staff_profiles_user_id_active_key"
    ON "staff_profiles"("user_id") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "staff_profiles_employee_code_active_key"
    ON "staff_profiles"("employee_code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "delivery_partner_profiles_user_id_active_key"
    ON "delivery_partner_profiles"("user_id") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "media_assets_object_key_active_key"
    ON "media_assets"("object_key") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "gift_cards_code_active_key"
    ON "gift_cards"("code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "promo_codes_code_active_key"
    ON "promo_codes"("code") WHERE "deleted_at" IS NULL;
