-- Add composite indexes for public homepage/catalogue read paths.

CREATE INDEX "outlets_public_metadata_idx"
    ON "outlets"("market", "is_active", "deleted_at", "name", "created_at");

CREATE INDEX "outlet_banners_public_lookup_idx"
    ON "outlet_banners"("outlet_id", "is_active", "deleted_at", "sort_order", "updated_at");

CREATE INDEX "kitchens_public_instant_idx"
    ON "kitchens"("outlet_id", "is_active", "deleted_at", "status", "accepts_instant", "is_accepting_orders", "sort_order");

CREATE INDEX "kitchens_public_preorder_idx"
    ON "kitchens"("outlet_id", "is_active", "deleted_at", "accepts_pre_orders", "status", "sort_order");

CREATE INDEX "delivery_zones_public_metadata_idx"
    ON "delivery_zones"("outlet_id", "is_active", "deleted_at", "sort_order", "created_at");

CREATE INDEX "categories_public_listing_idx"
    ON "categories"("kitchen_id", "is_active", "deleted_at", "sort_order");

CREATE INDEX "menu_items_public_delivery_idx"
    ON "menu_items"("kitchen_id", "is_active", "deleted_at", "is_available", "is_pre_order_only", "is_delivery_available", "sort_order");

CREATE INDEX "menu_items_public_pickup_idx"
    ON "menu_items"("kitchen_id", "is_active", "deleted_at", "is_available", "is_pre_order_only", "is_pickup_available", "sort_order");

CREATE INDEX "menu_items_public_category_idx"
    ON "menu_items"("category_id", "is_active", "deleted_at", "is_available", "sort_order");

CREATE INDEX "pre_order_slots_public_outlet_date_idx"
    ON "pre_order_slots"("outlet_id", "is_active", "fulfillment_date");

CREATE INDEX "pre_order_slot_items_public_menu_item_idx"
    ON "pre_order_slot_items"("menu_item_id", "is_active");

CREATE INDEX "pre_order_slot_items_public_slot_idx"
    ON "pre_order_slot_items"("slot_id", "is_active");
